"""The six analyst agents. Each agent owns a set of skills; every skill scores the
market from -1 (strongly bearish) to +1 (strongly bullish) and explains why.
An agent's vote is the weighted average of its skills."""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable

from . import indicators as ind

LONG, SHORT, NEUTRAL = "LONG", "SHORT", "NEUTRAL"


def clamp(x: float, lo: float = -1.0, hi: float = 1.0) -> float:
    return max(lo, min(hi, x))


@dataclass
class MarketContext:
    symbol: str
    candles: list[dict]            # primary timeframe, oldest first
    candles_htf: list[dict]        # higher timeframe, oldest first
    orderbook: dict                # {"bids": [(p, q)], "asks": [(p, q)]}
    funding: list[float]           # funding rate history, oldest first
    open_interest: list[float]     # oldest first
    long_short: list[float]        # account long/short ratio, oldest first
    ticker: dict = field(default_factory=dict)

    def col(self, key: str, htf: bool = False) -> list[float]:
        return [c[key] for c in (self.candles_htf if htf else self.candles)]

    @property
    def price(self) -> float:
        return self.candles[-1]["close"]


@dataclass
class SkillResult:
    skill: str
    score: float
    reason: str


@dataclass
class Skill:
    name: str
    description: str
    fn: Callable[[MarketContext], tuple[float, str]]
    weight: float = 1.0


@dataclass
class Vote:
    agent: str
    role: str
    direction: str
    confidence: float
    score: float
    details: list[SkillResult]
    veto: str | None = None
    extra: dict = field(default_factory=dict)


class Agent:
    name = "Agent"
    role = ""
    threshold = 0.15  # |score| needed to take a side

    def __init__(self):
        self.skills: list[Skill] = self.build_skills()

    def build_skills(self) -> list[Skill]:
        raise NotImplementedError

    def veto(self, ctx: MarketContext) -> str | None:
        return None

    def analyze(self, ctx: MarketContext) -> Vote:
        results, total, wsum = [], 0.0, 0.0
        for s in self.skills:
            try:
                score, reason = s.fn(ctx)
            except Exception as e:  # missing data etc. -> skill abstains
                score, reason = 0.0, f"no data ({e.__class__.__name__})"
            score = clamp(score)
            results.append(SkillResult(s.name, score, reason))
            total += score * s.weight
            wsum += s.weight
        score = total / wsum if wsum else 0.0
        veto = self.veto(ctx)
        if veto or abs(score) < self.threshold:
            direction = NEUTRAL
        else:
            direction = LONG if score > 0 else SHORT
        return Vote(self.name, self.role, direction, abs(score), score, results, veto, self.extras(ctx))

    def extras(self, ctx: MarketContext) -> dict:
        return {}


# ---------------------------------------------------------------- 1. Trend
class TrendStrategist(Agent):
    name, role = "Trend Strategist", "Reads the dominant direction across timeframes"

    def build_skills(self):
        return [
            Skill("EMA stack", "Alignment of EMA 20/50/200 and price", self.ema_stack, 1.5),
            Skill("ADX strength", "Is there a real trend, and which side (+DI/-DI) leads", self.adx_strength),
            Skill("Higher-timeframe bias", "EMA 21/55 trend on the higher timeframe", self.htf_bias, 1.5),
            Skill("Market structure", "Higher highs/lows vs lower highs/lows", self.structure),
        ]

    def ema_stack(self, ctx):
        c = ctx.col("close")
        e20, e50, e200 = ind.ema(c, 20)[-1], ind.ema(c, 50)[-1], ind.ema(c, 200)[-1]
        p = c[-1]
        if p > e20 > e50 > e200:
            return 1.0, "price > EMA20 > EMA50 > EMA200 (bull stack)"
        if p < e20 < e50 < e200:
            return -1.0, "price < EMA20 < EMA50 < EMA200 (bear stack)"
        s = (0.4 if p > e50 else -0.4) + (0.3 if e50 > e200 else -0.3)
        return s, f"mixed EMAs (price {'above' if p > e50 else 'below'} EMA50)"

    def adx_strength(self, ctx):
        a, pdi, mdi = ind.adx(ctx.col("high"), ctx.col("low"), ctx.col("close"))
        side = 1 if pdi[-1] > mdi[-1] else -1
        strength = clamp((a[-1] - 15) / 20, 0, 1)
        return side * strength, f"ADX {a[-1]:.1f}, +DI {pdi[-1]:.1f} / -DI {mdi[-1]:.1f}"

    def htf_bias(self, ctx):
        c = ctx.col("close", htf=True)
        e21, e55 = ind.ema(c, 21), ind.ema(c, 55)
        up = c[-1] > e21[-1] > e55[-1]
        down = c[-1] < e21[-1] < e55[-1]
        sl = ind.slope(e21, 10) * 200
        if up:
            return clamp(0.6 + sl), "higher timeframe uptrend"
        if down:
            return clamp(-0.6 + sl), "higher timeframe downtrend"
        return clamp(sl), "higher timeframe range"

    def structure(self, ctx):
        h, l = ctx.col("high"), ctx.col("low")
        seg = 12
        h1, h2 = max(h[-2 * seg:-seg]), max(h[-seg:])
        l1, l2 = min(l[-2 * seg:-seg]), min(l[-seg:])
        if h2 > h1 and l2 > l1:
            return 0.8, "higher high + higher low"
        if h2 < h1 and l2 < l1:
            return -0.8, "lower high + lower low"
        return 0.0, "no clean structure"


# ------------------------------------------------------------- 2. Momentum
class MomentumHunter(Agent):
    name, role = "Momentum Hunter", "Measures the speed and acceleration of price"

    def build_skills(self):
        return [
            Skill("RSI regime", "RSI in bull (55-70) / bear (30-45) zones; avoids extremes", self.rsi_regime, 1.2),
            Skill("MACD histogram", "Sign and acceleration of MACD histogram", self.macd_hist, 1.2),
            Skill("Stochastic cross", "%K vs %D cross away from extremes", self.stoch),
            Skill("Rate of change", "10-bar % move scaled by volatility", self.roc),
        ]

    def rsi_regime(self, ctx):
        r = ind.rsi(ctx.col("close"))[-1]
        if r >= 80:
            return -0.3, f"RSI {r:.1f} overbought (exhaustion risk)"
        if r <= 20:
            return 0.3, f"RSI {r:.1f} oversold (bounce risk)"
        if r > 70:  # still bullish, but fading as it stretches
            return 1 - (r - 70) / 10 * 0.8, f"RSI {r:.1f} strong but stretched"
        if r < 30:
            return -1 + (30 - r) / 10 * 0.8, f"RSI {r:.1f} weak but stretched"
        return clamp((r - 50) / 15), f"RSI {r:.1f}"

    def macd_hist(self, ctx):
        _, _, h = ind.macd(ctx.col("close"))
        p = ctx.price
        norm = h[-1] / (p * 0.002) if p else 0
        accel = 0.3 if h[-1] > h[-3] else -0.3
        return clamp(norm * 0.7 + accel), f"MACD hist {h[-1]:.4g} ({'rising' if accel > 0 else 'falling'})"

    def stoch(self, ctx):
        k, d = ind.stochastic(ctx.col("high"), ctx.col("low"), ctx.col("close"))
        if k[-1] > d[-1] and k[-1] < 85:
            return 0.6, f"%K {k[-1]:.0f} above %D {d[-1]:.0f}"
        if k[-1] < d[-1] and k[-1] > 15:
            return -0.6, f"%K {k[-1]:.0f} below %D {d[-1]:.0f}"
        return 0.0, f"stochastic at extreme ({k[-1]:.0f})"

    def roc(self, ctx):
        c = ctx.col("close")
        a = ind.atr(ctx.col("high"), ctx.col("low"), c)[-1]
        move = c[-1] - c[-11]
        return clamp(move / (3 * a) if a else 0), f"10-bar move {100 * move / c[-11]:+.2f}%"


# --------------------------------------------------------------- 3. Volume
class VolumeAnalyst(Agent):
    name, role = "Volume Analyst", "Checks whether real money backs the move"

    def build_skills(self):
        return [
            Skill("OBV trend", "On-balance volume slope", self.obv_trend, 1.2),
            Skill("Up/down volume", "Volume on green vs red candles (last 20)", self.updown, 1.2),
            Skill("VWAP position", "Price vs 24-bar VWAP", self.vwap_pos),
            Skill("Volume surge", "Last candles' volume vs 20-bar average, signed by candle", self.surge),
        ]

    def obv_trend(self, ctx):
        o = ind.obv(ctx.col("close"), ctx.col("volume"))
        vol_avg = sum(ctx.col("volume")[-20:]) / 20 or 1
        lb = 20
        ys = o[-lb:]
        xm = (lb - 1) / 2
        ym = sum(ys) / lb
        sl = sum((i - xm) * (y - ym) for i, y in enumerate(ys)) / sum((i - xm) ** 2 for i in range(lb))
        return clamp(sl / vol_avg * 1.5), f"OBV slope {sl / vol_avg:+.2f}x avg volume/bar"

    def updown(self, ctx):
        up = dn = 0.0
        for c in ctx.candles[-20:]:
            if c["close"] >= c["open"]:
                up += c["volume"]
            else:
                dn += c["volume"]
        tot = up + dn or 1
        return clamp((up - dn) / tot * 2), f"{100 * up / tot:.0f}% of volume on up candles"

    def vwap_pos(self, ctx):
        v = ind.vwap(ctx.col("high"), ctx.col("low"), ctx.col("close"), ctx.col("volume"))
        dev = (ctx.price - v) / v
        return clamp(dev * 100), f"price {100 * dev:+.2f}% vs VWAP {v:.6g}"

    def surge(self, ctx):
        vols = ctx.col("volume")
        avg = sum(vols[-23:-3]) / 20 or 1
        s = 0.0
        for c in ctx.candles[-3:]:
            sign = 1 if c["close"] >= c["open"] else -1
            s += sign * (c["volume"] / avg - 1)
        return clamp(s / 3), f"recent volume {sum(vols[-3:]) / 3 / avg:.2f}x average"


# ------------------------------------------------- 4. Volatility & Risk
class RiskManager(Agent):
    name, role = "Volatility & Risk Manager", "Sizes the danger, builds stops, vetoes bad setups"
    max_atr_pct = 4.0   # per-candle ATR above this = too wild
    min_atr_pct = 0.05  # below this = dead market, fees eat the edge

    def build_skills(self):
        return [
            Skill("Bollinger position", "Where price sits inside the bands / breakouts", self.bb_pos, 1.2),
            Skill("Squeeze breakout", "Band width expanding out of a squeeze", self.squeeze),
            Skill("Mean distance", "Distance from 20 SMA in ATRs (chasing penalty)", self.mean_dist),
        ]

    def _atr_pct(self, ctx):
        a = ind.atr(ctx.col("high"), ctx.col("low"), ctx.col("close"))[-1]
        return a, 100 * a / ctx.price

    def bb_pos(self, ctx):
        u, m, l = ind.bollinger(ctx.col("close"))
        p = ctx.price
        pos = (p - m[-1]) / ((u[-1] - l[-1]) / 2 or 1)  # -1 lower band .. +1 upper band
        return clamp(pos), f"%B position {pos:+.2f}"

    def squeeze(self, ctx):
        u, m, l = ind.bollinger(ctx.col("close"))
        widths = [(a - b) / c for a, b, c in zip(u, l, m)]
        now, base = widths[-1], sorted(widths[-120:])[len(widths[-120:]) // 4]
        side = 1 if ctx.price > m[-1] else -1
        if now > base * 1.3 and widths[-1] > widths[-4]:
            return side * 0.7, "bands expanding out of a squeeze"
        return side * 0.2, "no squeeze breakout"

    def mean_dist(self, ctx):
        m = ind.sma(ctx.col("close"), 20)[-1]
        a, _ = self._atr_pct(ctx)
        d = (ctx.price - m) / a if a else 0
        side = 1 if d > 0 else -1
        if abs(d) > 3.5:  # over-extended: don't chase
            return -side * 0.4, f"{d:+.1f} ATR from mean (over-extended)"
        return clamp(d / 2.5), f"{d:+.1f} ATR from mean"

    def veto(self, ctx):
        _, pct = self._atr_pct(ctx)
        if pct > self.max_atr_pct:
            return f"volatility too high (ATR {pct:.2f}%/candle)"
        if pct < self.min_atr_pct:
            return f"volatility too low (ATR {pct:.3f}%/candle)"
        return None

    def extras(self, ctx):
        a, pct = self._atr_pct(ctx)
        return {"atr": a, "atr_pct": pct,
                "swing_low": min(ctx.col("low")[-10:]), "swing_high": max(ctx.col("high")[-10:])}


# ---------------------------------------------------------- 5. Order book
class OrderBookReader(Agent):
    name, role = "Order Book Reader", "Reads live liquidity and who is pressing"

    def build_skills(self):
        return [
            Skill("Near-depth imbalance", "Bid vs ask size within 0.5% of mid", self.near_imb, 1.5),
            Skill("Full-depth imbalance", "Bid vs ask size across the visible book", self.full_imb),
            Skill("Wall detection", "Large resting orders acting as support/resistance", self.walls),
            Skill("Spread health", "Spread tight enough to trade", self.spread, 0.5),
        ]

    @staticmethod
    def _mid(ob):
        return (ob["bids"][0][0] + ob["asks"][0][0]) / 2

    def near_imb(self, ctx):
        ob = ctx.orderbook
        mid = self._mid(ob)
        b = sum(q for p, q in ob["bids"] if p >= mid * 0.995)
        a = sum(q for p, q in ob["asks"] if p <= mid * 1.005)
        imb = (b - a) / (b + a or 1)
        return clamp(imb * 2), f"near-book bids {100 * b / (b + a or 1):.0f}% / asks {100 * a / (b + a or 1):.0f}%"

    def full_imb(self, ctx):
        b = sum(q for _, q in ctx.orderbook["bids"])
        a = sum(q for _, q in ctx.orderbook["asks"])
        imb = (b - a) / (b + a or 1)
        return clamp(imb * 1.5), f"full-book imbalance {imb:+.2f}"

    def walls(self, ctx):
        bids, asks = ctx.orderbook["bids"], ctx.orderbook["asks"]
        avg = (sum(q for _, q in bids) + sum(q for _, q in asks)) / (len(bids) + len(asks) or 1)
        bw = max(bids, key=lambda x: x[1])
        aw = max(asks, key=lambda x: x[1])
        s, notes = 0.0, []
        if bw[1] > 4 * avg:
            s += 0.5
            notes.append(f"bid wall {bw[1]:.4g} @ {bw[0]:.6g}")
        if aw[1] > 4 * avg:
            s -= 0.5
            notes.append(f"ask wall {aw[1]:.4g} @ {aw[0]:.6g}")
        return s, ", ".join(notes) or "no significant walls"

    def spread(self, ctx):
        ob = ctx.orderbook
        sp = (ob["asks"][0][0] - ob["bids"][0][0]) / self._mid(ob) * 100
        return 0.0, f"spread {sp:.4f}%"  # neutral by itself; used as veto

    def veto(self, ctx):
        ob = ctx.orderbook
        if not ob.get("bids") or not ob.get("asks"):
            return "empty order book"
        sp = (ob["asks"][0][0] - ob["bids"][0][0]) / self._mid(ob) * 100
        return f"spread too wide ({sp:.3f}%)" if sp > 0.15 else None


# --------------------------------------------------- 6. Derivatives / sentiment
class DerivativesSentinel(Agent):
    name, role = "Derivatives & Sentiment Sentinel", "Funding, open interest and crowd positioning"

    def build_skills(self):
        return [
            Skill("Funding rate", "Extreme funding = crowded side (contrarian)", self.funding),
            Skill("OI vs price", "New money entering in the direction of price?", self.oi_price, 1.5),
            Skill("Crowd positioning", "Account long/short ratio (contrarian at extremes)", self.crowd),
            Skill("24h tape", "24h change from the ticker", self.tape, 0.7),
        ]

    def funding(self, ctx):
        f = ctx.funding[-1]
        avg = sum(ctx.funding[-6:]) / len(ctx.funding[-6:])
        bp = f * 10000
        if f > 0.0005:
            return -0.7, f"funding {bp:.2f} bp - longs overcrowded"
        if f < -0.0003:
            return 0.7, f"funding {bp:.2f} bp - shorts overcrowded"
        # mild funding: slight tilt with the paying side being the trend
        return clamp(avg * 2000), f"funding {bp:.2f} bp (normal)"

    def oi_price(self, ctx):
        oi, c = ctx.open_interest, ctx.col("close")
        lb = min(12, len(oi) - 1)
        doi = (oi[-1] - oi[-1 - lb]) / oi[-1 - lb]
        dp = (c[-1] - c[-1 - lb]) / c[-1 - lb]
        pd = 1 if dp > 0 else -1
        if doi > 0.01:
            return pd * clamp(0.5 + doi * 10, 0, 1), f"OI {100 * doi:+.1f}% with price {100 * dp:+.2f}% (new positions)"
        if doi < -0.01:
            return pd * 0.2, f"OI {100 * doi:+.1f}% with price {100 * dp:+.2f}% (closing, weak move)"
        return pd * 0.2, f"OI flat ({100 * doi:+.1f}%)"

    def crowd(self, ctx):
        r = ctx.long_short[-1]
        trend = r - ctx.long_short[0]
        if r > 2.5:
            return -0.6, f"L/S ratio {r:.2f} - retail heavily long"
        if r < 0.6:
            return 0.6, f"L/S ratio {r:.2f} - retail heavily short"
        return clamp(-trend * 0.5), f"L/S ratio {r:.2f} (balanced)"

    def tape(self, ctx):
        ch = float(ctx.ticker.get("price24hPcnt", 0))
        return clamp(ch * 15), f"24h change {100 * ch:+.2f}%"


ALL_AGENTS = [TrendStrategist, MomentumHunter, VolumeAnalyst, RiskManager, OrderBookReader, DerivativesSentinel]


def build_team() -> list[Agent]:
    return [cls() for cls in ALL_AGENTS]
