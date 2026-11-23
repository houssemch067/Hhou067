"""Pure-Python technical indicators (no numpy dependency)."""
from __future__ import annotations


def ema(values: list[float], period: int) -> list[float]:
    if not values:
        return []
    k = 2 / (period + 1)
    out = [values[0]]
    for v in values[1:]:
        out.append(v * k + out[-1] * (1 - k))
    return out


def sma(values: list[float], period: int) -> list[float]:
    out, s = [], 0.0
    for i, v in enumerate(values):
        s += v
        if i >= period:
            s -= values[i - period]
        out.append(s / min(i + 1, period))
    return out


def stdev(values: list[float]) -> float:
    m = sum(values) / len(values)
    return (sum((v - m) ** 2 for v in values) / len(values)) ** 0.5


def rsi(closes: list[float], period: int = 14) -> list[float]:
    gains, losses = [0.0], [0.0]
    for a, b in zip(closes, closes[1:]):
        d = b - a
        gains.append(max(d, 0.0))
        losses.append(max(-d, 0.0))
    # Wilder smoothing
    ag, al, out = 0.0, 0.0, []
    for i, (g, l) in enumerate(zip(gains, losses)):
        if i <= period:
            ag += g / period
            al += l / period
        else:
            ag = (ag * (period - 1) + g) / period
            al = (al * (period - 1) + l) / period
        out.append(100.0 if al == 0 else 100 - 100 / (1 + ag / al))
    return out


def macd(closes: list[float], fast=12, slow=26, signal=9):
    line = [f - s for f, s in zip(ema(closes, fast), ema(closes, slow))]
    sig = ema(line, signal)
    hist = [l - s for l, s in zip(line, sig)]
    return line, sig, hist


def true_range(highs, lows, closes) -> list[float]:
    tr = [highs[0] - lows[0]]
    for i in range(1, len(closes)):
        tr.append(max(highs[i] - lows[i], abs(highs[i] - closes[i - 1]), abs(lows[i] - closes[i - 1])))
    return tr


def atr(highs, lows, closes, period: int = 14) -> list[float]:
    tr = true_range(highs, lows, closes)
    out = [tr[0]]
    for v in tr[1:]:
        out.append((out[-1] * (period - 1) + v) / period)
    return out


def adx(highs, lows, closes, period: int = 14):
    """Returns (adx, +DI, -DI) series."""
    plus_dm, minus_dm = [0.0], [0.0]
    for i in range(1, len(closes)):
        up, down = highs[i] - highs[i - 1], lows[i - 1] - lows[i]
        plus_dm.append(up if up > down and up > 0 else 0.0)
        minus_dm.append(down if down > up and down > 0 else 0.0)
    tr = true_range(highs, lows, closes)

    def wilder(xs):
        out = [xs[0]]
        for v in xs[1:]:
            out.append(out[-1] - out[-1] / period + v)
        return out

    str_, spdm, smdm = wilder(tr), wilder(plus_dm), wilder(minus_dm)
    pdi = [100 * p / t if t else 0 for p, t in zip(spdm, str_)]
    mdi = [100 * m / t if t else 0 for m, t in zip(smdm, str_)]
    dx = [100 * abs(p - m) / (p + m) if (p + m) else 0 for p, m in zip(pdi, mdi)]
    adx_ = [dx[0]]
    for v in dx[1:]:
        adx_.append((adx_[-1] * (period - 1) + v) / period)
    return adx_, pdi, mdi


def stochastic(highs, lows, closes, period: int = 14, smooth: int = 3):
    k = []
    for i in range(len(closes)):
        lo, hi = min(lows[max(0, i - period + 1): i + 1]), max(highs[max(0, i - period + 1): i + 1])
        k.append(50.0 if hi == lo else 100 * (closes[i] - lo) / (hi - lo))
    d = sma(k, smooth)
    return k, d


def bollinger(closes: list[float], period: int = 20, mult: float = 2.0):
    mid = sma(closes, period)
    upper, lower = [], []
    for i in range(len(closes)):
        sd = stdev(closes[max(0, i - period + 1): i + 1])
        upper.append(mid[i] + mult * sd)
        lower.append(mid[i] - mult * sd)
    return upper, mid, lower


def obv(closes, volumes) -> list[float]:
    out = [0.0]
    for i in range(1, len(closes)):
        sign = 1 if closes[i] > closes[i - 1] else -1 if closes[i] < closes[i - 1] else 0
        out.append(out[-1] + sign * volumes[i])
    return out


def vwap(highs, lows, closes, volumes, window: int = 24) -> float:
    h, l, c, v = highs[-window:], lows[-window:], closes[-window:], volumes[-window:]
    tv = sum(v)
    return sum((a + b + d) / 3 * w for a, b, d, w in zip(h, l, c, v)) / tv if tv else c[-1]


def slope(values: list[float], lookback: int) -> float:
    """Least-squares slope of the last `lookback` points, normalised by mean |value|."""
    ys = values[-lookback:]
    n = len(ys)
    xm, ym = (n - 1) / 2, sum(ys) / n
    num = sum((i - xm) * (y - ym) for i, y in enumerate(ys))
    den = sum((i - xm) ** 2 for i in range(n)) or 1
    scale = (sum(abs(y) for y in ys) / n) or 1
    return num / den / scale
