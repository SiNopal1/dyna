"use client";

import { useEffect, useState } from "react";
import { Flame, Sparkles, Timer, Zap } from "lucide-react";
import {
  GAME_CONFIG,
  type SuperpowerKey,
  type SuperpowerState,
} from "@/lib/game-engine/gameConfig";

interface SuperpowerBarProps {
  state: SuperpowerState;
  disabled?: boolean;
  onActivate: (power: SuperpowerKey) => void;
}

export function SuperpowerBar({ state, disabled = false, onActivate }: SuperpowerBarProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  const scoreBoostUntilMs = state.scoreBoost.activeUntil
    ? new Date(state.scoreBoost.activeUntil).getTime()
    : 0;
  const scoreBoostRemainingMs = Math.max(0, scoreBoostUntilMs - nowMs);
  const scoreBoostActive = scoreBoostRemainingMs > 0;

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
      icon: Timer,
    },
  ];

  const multiplierSum =
    (state.doublePoints.active ? 2 : 1) * (scoreBoostActive ? 1.5 : 1);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700">
          <Sparkles className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
          Superpowers (Free · Stackable)
        </div>
        {multiplierSum > 1 && (
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-xs font-bold text-amber-900">
            Active Multiplier: {multiplierSum}x
          </span>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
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
              className={`flex min-h-12 flex-col items-start justify-between rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                item.active
                  ? "border-amber-500 bg-amber-50 text-amber-950"
                  : onCooldown
                    ? "border-slate-200 bg-slate-100 text-slate-500"
                    : "border-slate-300 bg-slate-50 text-slate-900 hover:border-blue-600 hover:bg-blue-50/60"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </span>
                {item.active ? (
                  <span className="rounded bg-amber-200 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-950">
                    {item.timerSec !== undefined ? `${item.timerSec}s` : "ACTIVE"}
                  </span>
                ) : onCooldown ? (
                  <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                    CD: {item.cooldown}q
                  </span>
                ) : (
                  <span className="rounded bg-blue-100 px-1.5 py-0.5 text-[11px] font-semibold text-blue-800">
                    Ready
                  </span>
                )}
              </div>
              <span className="mt-1 text-[11px] opacity-80">{item.effect}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
