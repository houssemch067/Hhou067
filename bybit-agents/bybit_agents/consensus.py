"""The council: runs all six agents on a symbol and only issues a deal when
every agent votes the same direction with enough conviction and nobody vetoes."""
from __future__ import annotations

from dataclasses import dataclass

from .agents import LONG, NEUTRAL, SHORT, Agent, MarketContext, Vote, build_team


@dataclass
class TradePlan:
    symbol: str
    direction: str
    entry: float
    stop_loss: float
    take_profit_1: float
    take_profit_2: float
    risk_pct: float          # distance entry->stop in %
    reward_risk: float       # to TP2
    position_qty: float | None
    conviction: float        # average agent confidence


@dataclass
class Verdict:
    symbol: str
    votes: list[Vote]
    unanimous: bool
    direction: str
    conviction: float
    plan: TradePlan | None
    blockers: list[str]


class Council:
    def __init__(self, agents: list[Agent] | None = None, min_confidence: float = 0.25,
                 atr_stop_mult: float = 1.5, account_size: float | None = None, risk_per_trade: float = 0.01):
        self.agents = agents or build_team()
        self.min_confidence = min_confidence
        self.atr_stop_mult = atr_stop_mult
        self.account_size = account_size
        self.risk_per_trade = risk_per_trade

    def deliberate(self, ctx: MarketContext) -> Verdict:
        votes = [a.analyze(ctx) for a in self.agents]
        blockers = []
        for v in votes:
            if v.veto:
                blockers.append(f"{v.agent} vetoed: {v.veto}")
            elif v.direction == NEUTRAL:
                blockers.append(f"{v.agent} is neutral (score {v.score:+.2f})")
            elif v.confidence < self.min_confidence:
                blockers.append(f"{v.agent} conviction too low ({v.confidence:.2f})")
        dirs = {v.direction for v in votes}
        if len(dirs - {NEUTRAL}) > 1:
            blockers.append("agents disagree on direction")
        unanimous = not blockers and len(dirs) == 1 and dirs <= {LONG, SHORT}
        direction = votes[0].direction if unanimous else NEUTRAL
        conviction = sum(v.confidence for v in votes) / len(votes)
        plan = self._plan(ctx, votes, direction, conviction) if unanimous else None
        if unanimous and plan is None:
            unanimous, direction = False, NEUTRAL
            blockers.append("could not build a valid stop/target")
        return Verdict(ctx.symbol, votes, unanimous, direction, conviction, plan, blockers)

    def _plan(self, ctx, votes, direction, conviction) -> TradePlan | None:
        risk = next(v for v in votes if "atr" in v.extra).extra
        entry, atr = ctx.price, risk["atr"]
        if direction == LONG:
            stop = min(entry - self.atr_stop_mult * atr, risk["swing_low"] - 0.2 * atr)
            r = entry - stop
            tp1, tp2 = entry + 2 * r, entry + 3 * r
        else:
            stop = max(entry + self.atr_stop_mult * atr, risk["swing_high"] + 0.2 * atr)
            r = stop - entry
            tp1, tp2 = entry - 2 * r, entry - 3 * r
        if r <= 0 or r / entry > 0.08:  # stop more than 8% away = not a clean setup
            return None
        qty = None
        if self.account_size:
            qty = self.account_size * self.risk_per_trade / r
        return TradePlan(ctx.symbol, direction, entry, stop, tp1, tp2, 100 * r / entry, 3.0, qty, conviction)
