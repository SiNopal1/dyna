"use client";

import { Coins, FlaskConical, Sparkles, Zap } from "lucide-react";
import {
  ALCHEMIST_CATALYST_COST,
  ALCHEMIST_RANK_META,
  ALCHEMIST_TIER_META,
  type AlchemistActionPayload,
  type AlchemistState,
  type PotionTier,
} from "@/lib/game-engine/modes";
import { AlchemistCauldronVisual } from "@/components/gameplay/AlchemistCauldronVisual";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface AlchemistHudProps {
  state: AlchemistState;
  disabled?: boolean;
  compact?: boolean;
  onAction?: (payload: AlchemistActionPayload) => Promise<void>;
}

const TIER_ORDER: readonly PotionTier[] = ["MYTHIC", "EPIC", "RARE", "COMMON", "FIZZLED"];

const TIER_BADGE_TONE: Record<PotionTier, "amber" | "indigo" | "blue" | "emerald" | "slate"> = {
  MYTHIC: "amber",
  EPIC: "indigo",
  RARE: "blue",
  COMMON: "emerald",
  FIZZLED: "slate",
};

export function AlchemistHud({
  state,
  disabled = false,
  compact = false,
  onAction,
}: AlchemistHudProps) {
  const goldPct = Math.min(
    100,
    Math.round((state.gold / Math.max(1, state.targetGold)) * 100),
  );
  const essencePct = Math.min(
    100,
    Math.round((state.essence / ALCHEMIST_CATALYST_COST) * 100),
  );
  const canCatalyst =
    !disabled &&
    state.outcome === "PLAYING" &&
    !state.catalystActive &&
    state.essence >= ALCHEMIST_CATALYST_COST;

  const rankLabel = ALCHEMIST_RANK_META[state.rank]?.label ?? state.rank;

  return (
    <Card className={`min-w-0 border-[#285d49]/70 bg-surface/95 ${compact ? "p-3 sm:p-3.5" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <FlaskConical
            className="h-4 w-4 shrink-0 text-[#4ade80] light:text-[#1d4738]"
            aria-hidden="true"
          />
          <span className="truncate font-display text-sm font-bold text-ink">Alchemist Lab</span>
          <Badge tone="emerald" className="shrink-0">
            {rankLabel}
          </Badge>
        </div>
        {state.mythicChain > 0 && (
          <Badge tone="amber" className="shrink-0">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            {state.mythicChain}× Mythic Chain
          </Badge>
        )}
      </div>

      <div className={compact ? "mt-2" : "mt-3"}>
        <AlchemistCauldronVisual
          tier={state.lastBrew?.tier ?? null}
          catalystActive={state.catalystActive}
          compact={compact}
        />
      </div>

      <div className="mt-2.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="flex items-center gap-1 text-ink-secondary">
            <Coins className="h-3.5 w-3.5 text-[#f59e0b]" aria-hidden="true" />
            Gold Earned
          </span>
          <span className="font-mono text-ink tabular-nums">
            {state.gold}g / {state.targetGold}g ({goldPct}%)
          </span>
        </div>
        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full rounded-full bg-[#f59e0b] transition-all duration-300"
            style={{ width: `${goldPct}%` }}
          />
        </div>
      </div>

      <div className="mt-2.5 rounded-lg border border-line bg-subtle/40 p-2.5">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="flex items-center gap-1 text-ink-secondary">
            <Zap className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden="true" />
            Arcane Essence
          </span>
          <span className="font-mono text-ink tabular-nums">
            {state.essence} ({ALCHEMIST_CATALYST_COST} for Catalyst)
          </span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full rounded-full bg-[#38bdf8] transition-all duration-300"
            style={{ width: `${essencePct}%` }}
          />
        </div>
        {onAction && (
          <Button
            type="button"
            size="sm"
            variant={state.catalystActive ? "signal" : "outline"}
            disabled={!canCatalyst}
            onClick={() => onAction({ action: "activate_catalyst" })}
            className="mt-2 min-h-9 w-full text-xs"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {state.catalystActive
              ? "Catalyst Primed (2× Next Brew Gold)"
              : `Activate Catalyst (-${ALCHEMIST_CATALYST_COST} Essence · 2× Gold)`}
          </Button>
        )}
      </div>

      <div className="mt-2.5 grid grid-cols-5 gap-1 text-center">
        {TIER_ORDER.map((tier) => (
          <div
            key={tier}
            className="rounded border border-line bg-subtle/40 px-1 py-1.5"
            title={ALCHEMIST_TIER_META[tier].label}
          >
            <p className="truncate font-mono text-[10px] font-semibold text-ink-muted">
              {ALCHEMIST_TIER_META[tier].shortLabel}
            </p>
            <p className="mt-0.5 font-mono text-xs font-bold text-ink tabular-nums">
              {state.tiers[tier] ?? 0}
            </p>
          </div>
        ))}
      </div>

      {state.lastBrew && (
        <div className="mt-2.5 rounded-lg border border-line bg-subtle/50 p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <Badge tone={TIER_BADGE_TONE[state.lastBrew.tier]}>
              {state.lastBrew.potionName}
            </Badge>
            <span className="font-mono text-[11px] font-bold text-ink tabular-nums">
              {state.lastBrew.accuracyPct}% · +{state.lastBrew.goldEarned}g
            </span>
          </div>
          <p className="mt-1.5 break-words text-xs leading-snug text-ink-secondary">
            {state.lastBrew.message}
          </p>
        </div>
      )}
    </Card>
  );
}
