"""Minimal read-only client for Bybit's public v5 market API (no API key needed)."""
from __future__ import annotations

import json
import time
import urllib.parse
import urllib.request

BASE_URL = "https://api.bybit.com"


class BybitError(RuntimeError):
    pass


class BybitClient:
    def __init__(self, base_url: str = BASE_URL, timeout: float = 10.0, category: str = "linear"):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.category = category

    def _get(self, path: str, **params) -> dict:
        params = {k: v for k, v in params.items() if v is not None}
        url = f"{self.base_url}{path}?{urllib.parse.urlencode(params)}"
        last_err: Exception | None = None
        for attempt in range(3):
            try:
                req = urllib.request.Request(url, headers={"User-Agent": "bybit-agents/1.0"})
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    data = json.loads(resp.read().decode())
                if data.get("retCode") != 0:
                    raise BybitError(f"{path}: {data.get('retMsg')}")
                return data["result"]
            except BybitError:
                raise
            except Exception as e:  # network hiccup -> retry with backoff
                last_err = e
                time.sleep(0.5 * 2 ** attempt)
        raise BybitError(f"{path}: {last_err}")

    # --- market data -----------------------------------------------------
    def klines(self, symbol: str, interval: str = "60", limit: int = 300) -> list[dict]:
        """Oldest-first list of candles: {ts, open, high, low, close, volume, turnover}."""
        res = self._get("/v5/market/kline", category=self.category, symbol=symbol,
                        interval=interval, limit=limit)
        rows = [
            {"ts": int(r[0]), "open": float(r[1]), "high": float(r[2]), "low": float(r[3]),
             "close": float(r[4]), "volume": float(r[5]), "turnover": float(r[6])}
            for r in res["list"]
        ]
        return list(reversed(rows))  # Bybit returns newest first

    def tickers(self, symbol: str | None = None) -> list[dict]:
        return self._get("/v5/market/tickers", category=self.category, symbol=symbol)["list"]

    def orderbook(self, symbol: str, limit: int = 50) -> dict:
        res = self._get("/v5/market/orderbook", category=self.category, symbol=symbol, limit=limit)
        return {
            "bids": [(float(p), float(q)) for p, q in res["b"]],
            "asks": [(float(p), float(q)) for p, q in res["a"]],
        }

    def funding_history(self, symbol: str, limit: int = 20) -> list[float]:
        res = self._get("/v5/market/funding/history", category=self.category, symbol=symbol, limit=limit)
        return [float(r["fundingRate"]) for r in reversed(res["list"])]

    def open_interest(self, symbol: str, interval: str = "1h", limit: int = 48) -> list[float]:
        res = self._get("/v5/market/open-interest", category=self.category, symbol=symbol,
                        intervalTime=interval, limit=limit)
        return [float(r["openInterest"]) for r in reversed(res["list"])]

    def long_short_ratio(self, symbol: str, period: str = "1h", limit: int = 24) -> list[float]:
        """Ratio of accounts long vs short (buyRatio / sellRatio), oldest first."""
        res = self._get("/v5/market/account-ratio", category=self.category, symbol=symbol,
                        period=period, limit=limit)
        out = []
        for r in reversed(res["list"]):
            buy, sell = float(r["buyRatio"]), float(r["sellRatio"])
            out.append(buy / sell if sell else 1.0)
        return out

    def top_symbols(self, n: int = 15, quote: str = "USDT") -> list[str]:
        """Most liquid perpetuals by 24h turnover."""
        rows = [t for t in self.tickers() if t["symbol"].endswith(quote)]
        rows.sort(key=lambda t: float(t.get("turnover24h") or 0), reverse=True)
        return [t["symbol"] for t in rows[:n]]
