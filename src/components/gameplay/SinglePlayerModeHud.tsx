"use client";

import { useEffect, useState } from "react";
import {
  Anchor,
  ChevronDown,
  ChevronUp,
  Coins,
  Cpu,
  Droplets,
  Heart,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  TrendingUp,
} from "lucide-react";
import {
  getTycoonUpgradeCost,
  TYCOON_UPGRADES,
  type BossRaidState,
  type KnowledgeTycoonState,
  type SaveTheShipState,
  type SinglePlayerModeKey,
  type TycoonUpgradeKey,
} from "@/lib/game-engine/modes";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface SinglePlayerModeHudProps {
  gameMode: SinglePlayerModeKey;
  modeState: unknown;
  disabled?: boolean;
  compact?: boolean;
  onBuyUpgrade?: (upgradeKey: TycoonUpgradeKey) => Promise<void>;
}

export function SinglePlayerModeHud({
  gameMode,
  modeState,
  disabled = false,
  compact = false,
  onBuyUpgrade,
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
        onBuyUpgrade={onBuyUpgrade}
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

function KnowledgeTycoonHud({
  state,
  disabled,
  compact,
  onBuyUpgrade,
}: {
  state: KnowledgeTycoonState;
  disabled: boolean;
  compact: boolean;
  onBuyUpgrade?: (upgradeKey: TycoonUpgradeKey) => Promise<void>;
}) {
  const [buying, setBuying] = useState<TycoonUpgradeKey | null>(null);
  const [shopOpen, setShopOpen] = useState(false);
  const progressPct = Math.min(
    100,
    Math.round((state.netWorth / Math.max(1, state.targetCoins)) * 100),
  );

  async function handleBuy(key: TycoonUpgradeKey) {
    if (!onBuyUpgrade || buying || disabled) return;
    setBuying(key);
    try {
      await onBuyUpgrade(key);
    } finally {
      setBuying(null);
    }
  }

  const multCost = getTycoonUpgradeCost(state, "COIN_MULTIPLIER");
  const minerCost = getTycoonUpgradeCost(state, "AUTO_MINER");
  const shieldCost = getTycoonUpgradeCost(state, "STREAK_SHIELD");

  return (
    <Card className={`min-w-0 border-[#5c4820]/60 bg-surface/95 ${compact ? "p-2.5 sm:p-3" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Coins className="h-4.5 w-4.5 shrink-0 text-[#f59e0b]" aria-hidden="true" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-sm font-bold text-ink tabular-nums">
                {state.coins} Coins
              </span>
              <Badge tone="amber">
                {state.netWorth} / {state.targetCoins}
              </Badge>
            </div>
            <p className="break-words text-[11px] text-ink-muted">
              {(1 + state.upgrades.coinMultiplierLevel * 0.5).toFixed(1)}× · +
              {state.upgrades.autoMinerLevel * 25}/5s · {state.upgrades.streakShields}/3 Shields
            </p>
          </div>
        </div>

        {compact && (
          <button
            type="button"
            onClick={() => setShopOpen((prev) => !prev)}
            aria-expanded={shopOpen}
            className="inline-flex min-h-11 items-center gap-1 rounded border border-line-strong bg-subtle px-3 text-xs font-semibold text-ink transition-colors hover:border-[#f59e0b] active:scale-[0.98] lg:hidden"
          >
            Shop
            {shopOpen ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      <div className={`${compact ? "mt-2" : "mt-3"} h-2 w-full overflow-hidden rounded-full bg-subtle`}>
        <div
          className="h-full rounded-full bg-[#f59e0b] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div
        className={`${
          compact
            ? `${shopOpen ? "mt-2 grid" : "hidden"} grid-cols-1 gap-1.5 sm:grid-cols-3 lg:mt-2 lg:grid lg:grid-cols-1`
            : "mt-3 grid gap-2 sm:grid-cols-3"
        }`}
      >
        <Button
          size="sm"
          variant="outline"
          disabled={disabled || buying !== null || multCost === null || state.coins < multCost}
          onClick={() => handleBuy("COIN_MULTIPLIER")}
          className={`justify-between text-xs ${compact ? "min-h-11 px-2.5 py-1.5 lg:min-h-9" : ""}`}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]" aria-hidden="true" />
            <span className="truncate">
              {TYCOON_UPGRADES.COIN_MULTIPLIER.name} Lv.{state.upgrades.coinMultiplierLevel}
            </span>
          </span>
          <span className="shrink-0 font-mono font-bold">
            {multCost === null ? "MAX" : `${multCost}c`}
          </span>
        </Button>

        <Button
          size="sm"
          variant="outline"
          disabled={disabled || buying !== null || minerCost === null || state.coins < minerCost}
          onClick={() => handleBuy("AUTO_MINER")}
          className={`justify-between text-xs ${compact ? "min-h-11 px-2.5 py-1.5 lg:min-h-9" : ""}`}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" aria-hidden="true" />
            <span className="truncate">
              {TYCOON_UPGRADES.AUTO_MINER.name} Lv.{state.upgrades.autoMinerLevel}
            </span>
          </span>
          <span className="shrink-0 font-mono font-bold">
            {minerCost === null ? "MAX" : `${minerCost}c`}
          </span>
        </Button>

        <Button
          size="sm"
          variant="outline"
          disabled={disabled || buying !== null || shieldCost === null || state.coins < shieldCost}
          onClick={() => handleBuy("STREAK_SHIELD")}
          className={`justify-between text-xs ${compact ? "min-h-11 px-2.5 py-1.5 lg:min-h-9" : ""}`}
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <Shield className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" aria-hidden="true" />
            <span className="truncate">
              {TYCOON_UPGRADES.STREAK_SHIELD.name} ({state.upgrades.streakShields}/3)
            </span>
          </span>
          <span className="shrink-0 font-mono font-bold">
            {shieldCost === null ? "MAX" : `${shieldCost}c`}
          </span>
        </Button>
      </div>

      {state.lastEvent && (
        <p className={`${compact ? "mt-1.5" : "mt-2.5"} flex items-start gap-1.5 break-words text-xs font-medium text-ink-secondary`}>
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f59e0b]" aria-hidden="true" />
          <span>{state.lastEvent.message}</span>
        </p>
      )}
    </Card>
  );
}
