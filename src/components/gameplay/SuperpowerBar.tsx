"use client";

import { useEffect, useState } from "react";
import { Flame, Layers, Timer, Zap } from "lucide-react";
import {
  GAME_CONFIG,
  type SuperpowerKey,
  type SuperpowerState,
} from "@/lib/game-engine/gameConfig";

interface SuperpowerBarProps {
  state: SuperpowerState;
  disabled?: boolean;
  onActivate: (power: SuperpowerKey) => void;
  compact?: boolean;
  orientation?: "horizontal" | "vertical";
}

export function SuperpowerBar({
  state,
  disabled = false,
  onActivate,
  compact = false,
  orientation = "horizontal",
}: SuperpowerBarProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const scoreBoostUntilMs = state.scoreBoost.activeUntil
    ? new Date(state.scoreBoost.activeUntil).getTime()
    : 0;
  const scoreBoostRemainingMs = Math.max(0, scoreBoostUntilMs - nowMs);
  const scoreBoostActive = scoreBoostRemainingMs > 0;
  const scoreBoostPct = scoreBoostActive
    ? Math.min(100, Math.round((scoreBoostRemainingMs / 15000) * 100))
    : 0;

  useEffect(() => {
    if (!state.scoreBoost.activeUntil) return;
    setNowMs(Date.now());
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 200);
    return () => clearInterval(id);
  }, [state.scoreBoost.activeUntil]);

  const items: Array<{
    key: SuperpowerKey;
    label: string;
    effect: string;
    active: boolean;
    cooldown: number;
    timerSec?: number;
    timerPct?: number;
    icon: typeof Flame;
  }> = [
    {
      key: "STREAK_BOOST",
      label: GAME_CONFIG.superpowers.STREAK_BOOST.name,
      effect: "+2 Streak on correct",
      active: state.streakBoost.active,
      cooldown: state.streakBoost.cooldownRemaining,
      icon: Flame,
    },
    {
      key: "DOUBLE_POINTS",
      label: GAME_CONFIG.superpowers.DOUBLE_POINTS.name,
      effect: "2.0x next answer",
      active: state.doublePoints.active,
      cooldown: state.doublePoints.cooldownRemaining,
      icon: Zap,
    },
    {
      key: "SCORE_BOOST",
      label: GAME_CONFIG.superpowers.SCORE_BOOST.name,
      effect: "1.5x for 15s",
      active: scoreBoostActive,
      cooldown: state.scoreBoost.cooldownRemaining,
      timerSec: scoreBoostActive ? Math.ceil(scoreBoostRemainingMs / 1000) : undefined,
      timerPct: scoreBoostActive ? scoreBoostPct : undefined,
      icon: Timer,
    },
  ];

  const multiplierSum =
    (state.doublePoints.active ? 2 : 1) * (scoreBoostActive ? 1.5 : 1);

  return (
    <div
      className={`rounded border border-line-strong bg-surface ${
        compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"
      }`}
    >
      <div className={`flex flex-wrap items-center justify-between gap-2 ${compact ? "mb-2" : "mb-3"}`}>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
          <Layers className="h-3.5 w-3.5 text-[#cae6dc] light:text-[#285d49]" aria-hidden="true" />
          Superpowers{compact ? "" : " (free and stackable)"}
        </div>
        {multiplierSum > 1 && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[#285d49] bg-[#13251f] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#cae6dc] light:bg-[#e3f1ec] light:text-[#1d4738]">
            Active: {multiplierSum}x
          </span>
        )}
      </div>

      <div
        className={`grid ${
          orientation === "vertical"
            ? "grid-cols-1 gap-2"
            : compact
              ? "grid-cols-3 gap-2"
              : "gap-2.5 sm:grid-cols-3"
        }`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const onCooldown = !item.active && item.cooldown > 0;
          const isDisabled = disabled || item.active || onCooldown;

          return (
            <button
              key={item.key}
              type="button"
              disabled={isDisabled}
              onClick={() => onActivate(item.key)}
              className={`flex flex-col items-start justify-between rounded border text-left transition-colors duration-150 ${
                compact ? "min-h-10 px-2.5 py-1.5" : "min-h-14 px-3.5 py-2.5"
              } ${
                item.active
                  ? "border-brand bg-brand-soft text-ink"
                  : onCooldown
                    ? "border-line bg-subtle/40 text-ink-muted opacity-70"
                    : "border-line-strong bg-subtle/70 text-ink hover:border-[#285d49] hover:bg-brand-soft/60"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <Icon
                    className={`h-3.5 w-3.5 ${item.active ? "text-[#cae6dc] light:text-[#285d49]" : "text-ink-secondary"}`}
                    aria-hidden="true"
                  />
                  {item.label}
                </span>
                {item.active ? (
                  <span className="rounded-full bg-[#285d49] px-2 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
                    {item.timerSec !== undefined ? `${item.timerSec}s` : "ACTIVE"}
                  </span>
                ) : onCooldown ? (
                  <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-muted tabular-nums">
                    CD: {item.cooldown}q
                  </span>
                ) : (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-[#cae6dc] light:text-[#1d4738]">
                    Ready
                  </span>
                )}
              </div>
              <span className={`${compact ? "mt-0.5 text-[10px]" : "mt-1 text-[11px]"} text-ink-secondary`}>
                {item.effect}
              </span>

              {item.timerPct !== undefined && (
                <div className={`${compact ? "mt-1" : "mt-2"} h-1 w-full overflow-hidden rounded-full bg-subtle`}>
                  <div
                    className="h-full rounded-full bg-[#cae6dc] light:bg-[#285d49] transition-all duration-200"
                    style={{ width: `${item.timerPct}%` }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
