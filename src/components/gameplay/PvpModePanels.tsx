"use client";

import { Coins, Gem, PackageOpen, Sparkles, Timer } from "lucide-react";
import {
  clampHighStakesWager,
  GOLD_HEIST_CHEST_LABELS,
  HIGH_STAKES_WAGERS,
  type GoldHeistState,
  type HighStakesState,
  type PvpModeKey,
} from "@/lib/game-engine/modes";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface PvpParticipantSummary {
  id: string;
  displayName: string;
  score: number;
}

interface PvpModePanelsProps {
  gameMode: PvpModeKey;
  status: string;
  modeState: unknown;
  participantId: string | null;
  participants: PvpParticipantSummary[];
  secondsLeft: number;
  currentIndex: number;
  totalQuestions: number;
  onPlaceBet: (wager: number) => Promise<void>;
  onPickChest: (chestIndex: number) => Promise<void>;
}

export function PvpModePanels({
  gameMode,
  status,
  modeState,
  participantId,
  participants,
  secondsLeft,
  currentIndex,
  totalQuestions,
  onPlaceBet,
  onPickChest,
}: PvpModePanelsProps) {
  const me = participants.find((p) => p.id === participantId) || null;
  const opp = participants.find((p) => p.id !== participantId) || null;

  if (gameMode === "HIGH_STAKES" && status === "BETTING") {
    const hs = (modeState || {}) as HighStakesState;
    const bets = hs.bets || {};
    const myBet = participantId ? bets[participantId] : undefined;
    const oppBet = opp ? bets[opp.id] : undefined;
    const myScore = me?.score ?? 1000;

    return (
      <Card className="min-w-0 border-[#5c4820] bg-surface p-3.5 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <Badge tone="amber">
              <Coins className="h-3.5 w-3.5" aria-hidden="true" />
              Round {currentIndex + 1}/{totalQuestions} · Place Your Wager
            </Badge>
            <h2 className="mt-2 font-display text-[clamp(1rem,2.4vw,1.25rem)] font-bold text-ink">
              How confident are you on the next question?
            </h2>
            {hs.roundPreview && (
              <p className="mt-1 text-xs text-ink-secondary sm:text-sm">
                Preview:{" "}
                <strong className="text-ink">
                  {hs.roundPreview.difficulty || "STANDARD"}
                </strong>{" "}
                ·{" "}
                <span className="font-mono text-xs">
                  {hs.roundPreview.type.replaceAll("_", " ")}
                </span>
              </p>
            )}
          </div>
          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-1.5 font-mono text-sm font-bold text-ink tabular-nums">
            <Timer className="h-4 w-4 text-signal" aria-hidden="true" />
            {secondsLeft}s
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {HIGH_STAKES_WAGERS.map((rawWager) => {
            const effective = clampHighStakesWager(rawWager, myScore);
            const selected = myBet === effective && myBet !== undefined;
            return (
              <Button
                key={rawWager}
                size="lg"
                variant={selected ? "primary" : "outline"}
                disabled={myBet !== undefined || effective <= 0}
                onClick={() => onPlaceBet(rawWager)}
                className="min-h-14 min-w-0 flex-col px-2 py-2.5 active:scale-[0.98] sm:px-4 sm:py-3"
              >
                <span className="font-mono text-base font-bold sm:text-lg">{effective} pts</span>
                <span className="text-[10px] font-normal opacity-80 sm:text-[11px]">
                  {rawWager === 100 ? "Safe" : rawWager === 250 ? "Bold" : "All-In"}
                </span>
              </Button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
          <span>
            Your stack: <strong className="font-mono text-ink">{myScore} pts</strong>{" "}
            {myBet !== undefined ? `(Locked: ${myBet} pts)` : "(Choose a chip)"}
          </span>
          {opp && (
            <span>
              {opp.displayName}:{" "}
              <strong className="text-ink">
                {oppBet !== undefined ? "Wager Locked" : "Deciding..."}
              </strong>
            </span>
          )}
        </div>
      </Card>
    );
  }

  if (gameMode === "GOLD_HEIST" && status === "CHEST_PICK") {
    const gh = (modeState || {}) as GoldHeistState;
    const eligible = gh.eligibleParticipantIds || [];
    const pickedBy = gh.pickedBy || {};
    const amEligible = participantId ? eligible.includes(participantId) : false;
    const myPick = participantId ? pickedBy[participantId] : undefined;

    return (
      <Card className="min-w-0 border-[#5c4820] bg-surface p-3.5 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <Badge tone="amber">
              <Gem className="h-3.5 w-3.5" aria-hidden="true" />
              Gold Heist Bonus Phase
            </Badge>
            <h2 className="mt-2 font-display text-[clamp(1rem,2.4vw,1.25rem)] font-bold text-ink">
              {amEligible
                ? myPick
                  ? "Chest Opened!"
                  : "Pick 1 of 3 Mystery Chests!"
                : "Rival is picking a Mystery Chest..."}
            </h2>
          </div>
          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-1.5 font-mono text-sm font-bold text-ink tabular-nums">
            <Timer className="h-4 w-4 text-signal" aria-hidden="true" />
            {secondsLeft}s
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
          {[0, 1, 2].map((idx) => {
            const pickedThis = myPick?.chestIndex === idx;
            const meta = pickedThis ? GOLD_HEIST_CHEST_LABELS[myPick.chestType] : null;
            return (
              <button
                key={idx}
                type="button"
                disabled={!amEligible || Boolean(myPick)}
                onClick={() => onPickChest(idx)}
                className={`flex min-h-20 min-w-0 flex-col items-center justify-center rounded-xl border p-2.5 text-center transition-all active:scale-[0.98] sm:min-h-28 sm:p-4 ${
                  pickedThis
                    ? "border-brand bg-brand-soft text-ink ring-1 ring-brand"
                    : amEligible && !myPick
                      ? "border-line-strong bg-subtle/60 hover:border-[#f59e0b] hover:bg-subtle cursor-pointer"
                      : "border-line bg-subtle/20 opacity-60"
                }`}
              >
                <PackageOpen
                  className={`h-6 w-6 sm:h-7 sm:w-7 ${
                    pickedThis ? "text-[#f59e0b]" : "text-ink-secondary"
                  }`}
                  aria-hidden="true"
                />
                <span className="mt-1.5 font-display text-xs font-bold text-ink sm:mt-2 sm:text-sm">
                  {meta ? meta.title : `Chest #${idx + 1}`}
                </span>
                <span className="mt-0.5 line-clamp-2 text-[10px] text-ink-muted sm:text-xs">
                  {meta ? meta.subtitle : amEligible ? "Tap to open" : "Locked"}
                </span>
              </button>
            );
          })}
        </div>

        {(gh.lastRoundEvents || []).length > 0 && (
          <div className="mt-4 space-y-1.5 border-t border-line pt-3">
            {gh.lastRoundEvents.map((ev, i) => (
              <p key={i} className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                <Sparkles className="h-3.5 w-3.5 text-[#f59e0b]" aria-hidden="true" />
                {ev.message}
              </p>
            ))}
          </div>
        )}
      </Card>
    );
  }

  return null;
}

export function PvpRoundModeSummary({
  gameMode,
  modeState,
  participants,
}: {
  gameMode: PvpModeKey;
  modeState: unknown;
  participants: PvpParticipantSummary[];
}) {
  if (gameMode === "GOLD_HEIST" && modeState && typeof modeState === "object") {
    const events = (modeState as GoldHeistState).lastRoundEvents || [];
    if (events.length === 0) return null;
    return (
      <div className="mt-3 space-y-1">
        {events.map((ev, i) => (
          <p key={i} className="text-xs font-medium text-[#f59e0b]">
            {ev.message}
          </p>
        ))}
      </div>
    );
  }

  if (gameMode === "HIGH_STAKES" && modeState && typeof modeState === "object") {
    const outcomes = (modeState as HighStakesState).lastRoundOutcomes || [];
    if (outcomes.length === 0) return null;
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        {outcomes.map((o, i) => {
          const player = participants.find((p) => p.id === o.participantId);
          return (
            <span
              key={i}
              className="rounded-md border border-line bg-surface px-2.5 py-1 font-mono text-xs font-semibold text-ink tabular-nums"
            >
              {player?.displayName || "Player"}: Bet {o.wager} →{" "}
              {o.delta >= 0 ? `+${o.delta}` : o.delta} pts
            </span>
          );
        })}
      </div>
    );
  }

  return null;
}
