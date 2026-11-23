"""CLI: python -m bybit_agents [--symbols BTCUSDT,ETHUSDT] [--top 15] [--interval 60] [--demo]"""
from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict

from .bybit_client import BybitClient, BybitError
from .consensus import Council, Verdict
from .data import demo_context, live_context

ICON = {"LONG": "▲", "SHORT": "▼", "NEUTRAL": "•"}


def fmt(x: float) -> str:
    return f"{x:.6g}"


def print_verdict(v: Verdict, verbose: bool) -> None:
    head = f"\n=== {v.symbol}: " + (f"UNANIMOUS {v.direction}" if v.unanimous else "no deal") + \
           f"  (avg conviction {v.conviction:.2f}) ==="
    print(head)
    for vote in v.votes:
        tag = f"VETO: {vote.veto}" if vote.veto else f"{vote.direction:<7} conf {vote.confidence:.2f}"
        print(f"  {ICON[vote.direction]} {vote.agent:<34} {tag}")
        if verbose:
            for s in vote.details:
                print(f"       - {s.skill:<22} {s.score:+.2f}  {s.reason}")
    if not v.unanimous and v.blockers:
        print("  blockers: " + "; ".join(v.blockers[:3]))


def print_deal(v: Verdict) -> None:
    p = v.plan
    print("\n" + "#" * 64)
    print(f"#  AGREED DEAL: {p.direction} {p.symbol}")
    print(f"#  entry {fmt(p.entry)} | stop {fmt(p.stop_loss)} ({p.risk_pct:.2f}% risk)")
    print(f"#  TP1 {fmt(p.take_profit_1)} (2R) | TP2 {fmt(p.take_profit_2)} (3R)")
    if p.position_qty:
        print(f"#  size {p.position_qty:.6g} contracts for your risk budget")
    print(f"#  conviction {p.conviction:.2f} - all 6 agents agree")
    print("#" * 64)


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Six-agent Bybit market council (analysis only, no orders).")
    ap.add_argument("--symbols", help="comma list, e.g. BTCUSDT,ETHUSDT (default: top liquid perps)")
    ap.add_argument("--top", type=int, default=15, help="scan N most liquid USDT perps")
    ap.add_argument("--interval", default="60", help="candle interval: 5,15,30,60,120,240,D")
    ap.add_argument("--min-confidence", type=float, default=0.25)
    ap.add_argument("--account", type=float, help="account size in USDT (for position sizing)")
    ap.add_argument("--risk", type=float, default=0.01, help="fraction of account risked per trade")
    ap.add_argument("--testnet", action="store_true", help="use api-testnet.bybit.com")
    ap.add_argument("--demo", action="store_true", help="offline simulated market (no network)")
    ap.add_argument("-v", "--verbose", action="store_true", help="show every skill's reasoning")
    ap.add_argument("--json", action="store_true", help="machine-readable output")
    a = ap.parse_args(argv)

    council = Council(min_confidence=a.min_confidence, account_size=a.account, risk_per_trade=a.risk)

    if a.demo:
        contexts = [demo_context(s, r) for s, r in
                    [("DEMO-BULLUSDT", "bull"), ("DEMO-BEARUSDT", "bear"), ("DEMO-CHOPUSDT", "chop")]]
    else:
        client = BybitClient("https://api-testnet.bybit.com" if a.testnet else "https://api.bybit.com")
        try:
            symbols = a.symbols.split(",") if a.symbols else client.top_symbols(a.top)
        except BybitError as e:
            print(f"Cannot reach Bybit: {e}", file=sys.stderr)
            return 2
        contexts = []
        for s in symbols:
            try:
                contexts.append(live_context(client, s.strip().upper(), a.interval))
            except BybitError as e:
                print(f"skip {s}: {e}", file=sys.stderr)
        if not contexts:
            print("No market data could be loaded from Bybit.", file=sys.stderr)
            return 2

    verdicts = [council.deliberate(c) for c in contexts]
    deals = sorted([v for v in verdicts if v.unanimous], key=lambda v: v.conviction, reverse=True)

    if a.json:
        print(json.dumps({"deals": [asdict(v.plan) for v in deals],
                          "verdicts": [asdict(v) for v in verdicts]}, indent=2, default=str))
        return 0

    for v in verdicts:
        print_verdict(v, a.verbose)
    if deals:
        print_deal(deals[0])
        if len(deals) > 1:
            print("other unanimous setups: " + ", ".join(f"{d.direction} {d.symbol}" for d in deals[1:]))
    else:
        print("\nNo unanimous deal right now - the council stays flat. (No trade is also a position.)")
    print("\nAnalysis only, not financial advice. Agreement between indicators does not guarantee profit.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
