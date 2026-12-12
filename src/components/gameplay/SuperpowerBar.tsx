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
      className={`min-w-0 shrink-0 rounded border border-line-strong bg-surface ${
        compact ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"
      }`}
    >
      <div className={`flex flex-wrap items-center justify-between gap-2 ${compact ? "mb-1.5" : "mb-3"}`}>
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
              ? "grid-cols-3 gap-1.5 sm:gap-2"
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
              className={`flex min-w-0 flex-col items-start justify-between rounded border text-left transition-all duration-150 active:scale-[0.98] ${
                compact ? "min-h-11 px-2 py-1.5 sm:px-2.5" : "min-h-14 px-3.5 py-2.5"
              } ${
                item.active
                  ? "border-brand bg-brand-soft text-ink"
                  : onCooldown
                    ? "border-line bg-subtle/40 text-ink-muted opacity-70"
                    : "border-line-strong bg-subtle/70 text-ink hover:border-[#285d49] hover:bg-brand-soft/60"
              }`}
            >
              <div
                className={`flex w-full min-w-0 items-center justify-between gap-1 ${
                  compact && orientation === "horizontal" ? "flex-wrap sm:flex-nowrap" : ""
                }`}
              >
                <span
                  className={`inline-flex min-w-0 items-center gap-1 font-semibold ${
                    compact && orientation === "horizontal"
                      ? "text-[11px] leading-tight sm:text-xs"
                      : "text-xs"
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${item.active ? "text-[#cae6dc] light:text-[#285d49]" : "text-ink-secondary"}`}
                    aria-hidden="true"
                  />
                  <span
                    className={
                      compact && orientation === "horizontal"
                        ? "hidden sm:inline sm:truncate"
                        : "truncate"
                    }
                  >
                    {item.label}
                  </span>
                </span>
                {item.active ? (
                  <span className="shrink-0 rounded-full bg-[#285d49] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums sm:px-2 sm:text-[11px]">
                    {item.timerSec !== undefined ? `${item.timerSec}s` : "ON"}
                  </span>
                ) : onCooldown ? (
                  <span className="shrink-0 rounded-full bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-muted tabular-nums sm:px-2 sm:text-[11px]">
                    {item.cooldown}q
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-[#cae6dc] light:text-[#1d4738] sm:px-2 sm:text-[11px]">
                    Ready
                  </span>
                )}
              </div>
              {compact && orientation === "horizontal" && (
                <span className="mt-1 w-full text-[11px] font-semibold leading-tight text-ink sm:hidden">
                  {item.label}
                </span>
              )}
              <span
                className={`${
                  compact
                    ? orientation === "horizontal"
                      ? "hidden sm:block mt-0.5 text-[10px]"
                      : "mt-0.5 text-[10px]"
                    : "mt-1 text-[11px]"
                } truncate w-full text-ink-secondary`}
              >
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
