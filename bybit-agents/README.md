# Bybit Agent Council

Six specialist agents analyse Bybit USDT perpetuals. Each one has its own skills. A deal is
only issued when **all six vote the same direction**, each with enough conviction, and nobody uses a veto.

The tool is **read-only**. It uses Bybit's public market API, needs no API key, and never places orders.

| # | Agent | Skills |
|---|-------|--------|
| 1 | **Trend Strategist** | EMA 20/50/200 stack · ADX strength (+DI/-DI) · higher-timeframe bias · market structure (HH/HL) |
| 2 | **Momentum Hunter** | RSI regime · MACD histogram acceleration · Stochastic cross · volatility-scaled rate of change |
| 3 | **Volume Analyst** | OBV trend · up vs down volume · VWAP position · volume surge |
| 4 | **Volatility & Risk Manager** | Bollinger position · squeeze breakout · distance from the mean (no chasing) · **veto** on extreme or dead volatility · builds the stop loss |
| 5 | **Order Book Reader** | Near-depth imbalance (±0.5%) · full-depth imbalance · bid/ask wall detection · **veto** on a wide spread |
| 6 | **Derivatives & Sentiment Sentinel** | Funding rate (contrarian at extremes) · open interest vs price · account long/short ratio · 24h tape |

Each skill scores from −1 (bearish) to +1 (bullish) and gives a reason. An agent's vote is the weighted
average of its skills: LONG or SHORT if |score| ≥ 0.15, otherwise NEUTRAL.
The council (`consensus.py`) requires all six votes to be LONG, or all six SHORT, with confidence ≥ `--min-confidence`.
When they agree, it builds a trade plan:

- **Stop loss:** 1.5 × ATR, or beyond the last 10-candle swing, whichever is wider.
- **Targets:** TP1 at 2R and TP2 at 3R.
- **Position size:** optional, computed from `--account` and `--risk`.

## Run

Requires Python 3.9+. It uses only the standard library, so there is nothing to install.

```bash
cd bybit-agents
python -m bybit_agents                        # scan the 15 most liquid USDT perps, 1h candles
python -m bybit_agents --symbols BTCUSDT,ETHUSDT,SOLUSDT -v   # -v shows every skill's reasoning
python -m bybit_agents --interval 15 --top 30 --account 1000 --risk 0.01
python -m bybit_agents --json                 # machine-readable output
python -m bybit_agents --demo -v              # offline simulated market, no network needed
```

## Honest warning

When all six agents agree, the indicators line up. That is all it means. Agreement is **not** a guaranteed win,
and no system can promise one. Most scans will end with "no deal", and that is intended: unanimity is a strict filter.
Before you risk real money, backtest the rules and paper-trade them, for example on Bybit testnet. Always use the stop loss.
This is not financial advice.
