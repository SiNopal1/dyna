"use client";

import { useEffect, useState } from "react";
import { Anchor, Droplets, Heart, ShieldAlert, Swords } from "lucide-react";
import type {
  AlchemistActionPayload,
  AlchemistState,
  BossRaidState,
  KnowledgeTycoonState,
  SaveTheShipState,
  SinglePlayerModeKey,
  TycoonActionPayload,
} from "@/lib/game-engine/modes";
import { AlchemistHud } from "@/components/gameplay/AlchemistHud";
import { KnowledgeTycoonHud } from "@/components/gameplay/KnowledgeTycoonHud";
import { SaveTheShipVisual } from "@/components/gameplay/SaveTheShipVisual";
import { Badge, Card } from "@/components/ui/Card";

interface SinglePlayerModeHudProps {
  gameMode: SinglePlayerModeKey;
  modeState: unknown;
  disabled?: boolean;
  compact?: boolean;
  onTycoonAction?: (payload: TycoonActionPayload) => Promise<void>;
  onAlchemistAction?: (payload: AlchemistActionPayload) => Promise<void>;
}

export function SinglePlayerModeHud({
  gameMode,
  modeState,
  disabled = false,
  compact = false,
  onTycoonAction,
  onAlchemistAction,
}: SinglePlayerModeHudProps) {
  if (gameMode === "CLASSIC" || !modeState || typeof modeState !== "object") {
    return null;
  }

  if (gameMode === "BOSS_RAID") {
    return <BossRaidHud state={modeState as BossRaidState} compact={compact} />;
  }

  if (gameMode === "SAVE_THE_SHIP") {
    return <SaveTheShipHud state={modeState as SaveTheShipState} paused={disabled} compact={compact} />;
  }

  if (gameMode === "KNOWLEDGE_TYCOON") {
    return (
      <KnowledgeTycoonHud
        state={modeState as KnowledgeTycoonState}
        disabled={disabled}
        compact={compact}
        onAction={onTycoonAction}
      />
    );
  }

  if (gameMode === "ALCHEMIST") {
    return (
      <AlchemistHud
        state={modeState as AlchemistState}
        disabled={disabled}
        compact={compact}
        onAction={onAlchemistAction}
      />
    );
  }

  return null;
}

function BossRaidHud({ state, compact }: { state: BossRaidState; compact: boolean }) {
  const hpPct = Math.max(0, Math.min(100, Math.round((state.bossHp / Math.max(1, state.maxBossHp)) * 100)));

  return (
    <Card className={`min-w-0 border-[#7f1d1d]/60 bg-surface/95 ${compact ? "p-2.5 sm:p-3" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <div
            className={`flex shrink-0 items-center justify-center rounded-lg border border-[#7f1d1d] bg-[#2b1215] text-[#fca5a5] ${
              compact ? "h-8 w-8" : "h-9 w-9"
            }`}
          >
            <Swords className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate font-display text-sm font-bold text-ink">{state.bossName}</p>
              {state.shieldActive && (
                <Badge tone="amber">
                  <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                  {compact ? "Shield" : "Shield Active (Use Double Points or Hard!)"}
                </Badge>
              )}
            </div>
            <p className="font-mono text-xs text-ink-muted tabular-nums">
              HP: {state.bossHp} / {state.maxBossHp} ({hpPct}%)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1" aria-label={`Player hearts: ${state.playerHp} of ${state.maxPlayerHp}`}>
          {Array.from({ length: state.maxPlayerHp }).map((_, i) => {
            const alive = i < state.playerHp;
            return (
              <Heart
                key={i}
                className={`${compact ? "h-4 w-4" : "h-5 w-5"} transition-colors ${
                  alive
                    ? "fill-[#ef4444] text-[#ef4444]"
                    : "text-line-strong"
                }`}
                aria-hidden="true"
              />
            );
          })}
        </div>
      </div>

      <div className={`${compact ? "mt-2 h-2.5" : "mt-3 h-3"} w-full overflow-hidden rounded-full bg-subtle`}>
        <div
          className="h-full rounded-full bg-[#dc2626] transition-all duration-300"
          style={{ width: `${hpPct}%` }}
        />
      </div>

      {state.lastEvent && (
        <p className={`${compact ? "mt-1.5" : "mt-2.5"} break-words text-xs font-medium text-ink-secondary`}>
          {state.lastEvent.message}
        </p>
      )}
    </Card>
  );
}

function SaveTheShipHud({
  state,
  paused,
  compact,
}: {
  state: SaveTheShipState;
  paused: boolean;
  compact: boolean;
}) {
  const [liveWater, setLiveWater] = useState(state.waterLevel);

  useEffect(() => {
    setLiveWater(state.waterLevel);
    if (paused || state.outcome !== "PLAYING") return;

    const baseTime = state.lastUpdatedAt ? new Date(state.lastUpdatedAt).getTime() : Date.now();
    const id = setInterval(() => {
      const elapsedSec = Math.max(0, (Date.now() - baseTime) / 1000);
      const previewWater = Math.min(
        100,
        Math.round((state.waterLevel + Math.min(25, elapsedSec * state.leakRatePerSec)) * 10) / 10,
      );
      setLiveWater(previewWater);
    }, 350);
    return () => clearInterval(id);
  }, [state.waterLevel, state.leakRatePerSec, state.lastUpdatedAt, state.outcome, paused]);

  const voyagePct = Math.min(
    100,
    Math.round((state.distanceTraveled / Math.max(1, state.targetDistance)) * 100),
  );

  return (
    <Card className={`min-w-0 border-brand/40 bg-surface/95 ${compact ? "p-2.5 sm:p-3" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Anchor className="h-4 w-4 shrink-0 text-brand dark:text-[#93bce8]" aria-hidden="true" />
          <span className="truncate font-display text-sm font-bold text-ink">Save the Ship</span>
          <Badge tone="blue" className="shrink-0">
            {state.distanceTraveled}/{state.targetDistance} ({voyagePct}%)
          </Badge>
        </div>
        <span className="font-mono text-xs font-semibold text-ink-muted tabular-nums">
          +{state.leakRatePerSec.toFixed(1)}%/s
        </span>
      </div>

      <div className={compact ? "mt-2" : "mt-3"}>
        <SaveTheShipVisual
          hullIntegrity={state.hullIntegrity}
          waterLevel={liveWater}
          outcome={state.outcome}
          lastEventType={state.lastEvent?.type ?? null}
          compact={compact}
        />
      </div>

      <div className={compact ? "mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5 lg:grid-cols-1 lg:gap-2" : "mt-3 grid gap-3 sm:grid-cols-2"}>
        <div>
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-ink-secondary">Hull Integrity</span>
            <span className="font-mono text-ink tabular-nums">{state.hullIntegrity}%</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-subtle">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                state.hullIntegrity <= 35 ? "bg-[#dc2626]" : "bg-[#15803d]"
              }`}
              style={{ width: `${state.hullIntegrity}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="flex items-center gap-1 text-ink-secondary">
              <Droplets className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden="true" />
              Water Level
            </span>
            <span
              className={`font-mono tabular-nums ${
                liveWater >= 75 ? "font-bold text-[#ef4444]" : "text-ink"
              }`}
            >
              {liveWater.toFixed(1)}%
            </span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-subtle">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                liveWater >= 75 ? "bg-[#dc2626]" : "bg-[#0284c7]"
              }`}
              style={{ width: `${Math.min(100, liveWater)}%` }}
            />
          </div>
        </div>
      </div>

      {state.lastEvent && (
        <p className={`${compact ? "mt-1.5" : "mt-2.5"} break-words text-xs font-medium text-ink-secondary`}>
          {state.lastEvent.message}
        </p>
      )}
    </Card>
  );
}
