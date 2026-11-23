"""Builds MarketContext objects from live Bybit data, or from a simulated market."""
from __future__ import annotations

import math
import random

from .agents import MarketContext
from .bybit_client import BybitClient

HTF = {"5": "60", "15": "240", "30": "240", "60": "240", "120": "D", "240": "D", "D": "W"}


def live_context(client: BybitClient, symbol: str, interval: str = "60") -> MarketContext:
    oi_int = {"5": "5min", "15": "15min", "30": "30min"}.get(interval, "1h")
    return MarketContext(
        symbol=symbol,
        candles=client.klines(symbol, interval, 300),
        candles_htf=client.klines(symbol, HTF.get(interval, "D"), 200),
        orderbook=client.orderbook(symbol, 50),
        funding=client.funding_history(symbol, 20),
        open_interest=client.open_interest(symbol, oi_int, 48),
        long_short=client.long_short_ratio(symbol, "1h", 24),
        ticker=(client.tickers(symbol) or [{}])[0],
    )


def _walk(n, start, drift, vol, rng):
    candles, p = [], start
    for i in range(n):
        o = p
        p = max(0.01, p * (1 + drift + rng.gauss(0, vol)))
        hi, lo = max(o, p) * (1 + abs(rng.gauss(0, vol / 2))), min(o, p) * (1 - abs(rng.gauss(0, vol / 2)))
        v = 1000 * (1 + abs(rng.gauss(0, 0.4))) * (1.6 if (p > o) == (drift > 0) and drift else 1.0)
        candles.append({"ts": i, "open": o, "high": hi, "low": lo, "close": p, "volume": v, "turnover": v * p})
    return candles


def demo_context(symbol: str, regime: str, seed: int = 7) -> MarketContext:
    """regime: 'bull' | 'bear' | 'chop' - synthetic data for offline testing."""
    rng = random.Random(f"{symbol}-{seed}")
    drift = {"bull": 0.0025, "bear": -0.0025, "chop": 0.0}[regime]
    candles = _walk(300, 100.0, drift, 0.004, rng)
    htf = _walk(200, 80.0, drift * 3, 0.008, rng)
    mid = candles[-1]["close"]
    tilt = {"bull": 1.6, "bear": 0.6, "chop": 1.0}[regime]
    bids = [(mid * (1 - 0.0002 * (i + 1)), rng.uniform(5, 15) * tilt) for i in range(50)]
    asks = [(mid * (1 + 0.0002 * (i + 1)), rng.uniform(5, 15) / tilt) for i in range(50)]
    sign = {"bull": 1, "bear": -1, "chop": 0}[regime]
    oi = [1e6 * (1 + 0.003 * i * abs(sign) + 0.002 * math.sin(i)) for i in range(48)]
    return MarketContext(
        symbol=symbol, candles=candles, candles_htf=htf,
        orderbook={"bids": bids, "asks": asks},
        funding=[0.0001 * sign + 0.00002 * rng.uniform(-1, 1) for _ in range(20)],
        open_interest=oi,
        long_short=[1.0 - 0.01 * sign * i for i in range(24)],
        ticker={"price24hPcnt": str((candles[-1]["close"] / candles[-25]["close"]) - 1)},
    )
