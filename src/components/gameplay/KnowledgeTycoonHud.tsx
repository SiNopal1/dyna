"use client";

import { useState } from "react";
import {
  Activity,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Coins,
  Cpu,
  FlaskConical,
  Megaphone,
  Network,
  Shield,
  Sparkles,
  Swords,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";
import {
  getGrantDiscountAssetKey,
  getTycoonAssetCost,
  TYCOON_ASSET_ORDER,
  TYCOON_ASSETS,
  TYCOON_DISRUPT_COST,
  TYCOON_MARKET_META,
  TYCOON_SYNERGY_META,
  TYCOON_TIER_META,
  type KnowledgeTycoonState,
  type TycoonActionPayload,
  type TycoonAssetKey,
  type TycoonMarketPhase,
} from "@/lib/game-engine/modes";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface KnowledgeTycoonHudProps {
  state: KnowledgeTycoonState;
  disabled?: boolean;
  compact?: boolean;
  onAction?: (payload: TycoonActionPayload) => Promise<void>;
}

const MARKET_TONE: Record<
  TycoonMarketPhase,
  "emerald" | "red" | "blue" | "amber" | "signal"
> = {
  BULL: "emerald",
  BEAR: "red",
  HYPE: "blue",
  AUDIT: "amber",
  GRANT: "signal",
};

const ASSET_ICONS: Record<TycoonAssetKey, typeof FlaskConical> = {
  RESEARCH_LAB: FlaskConical,
  DATA_CENTER: Cpu,
  VENTURE_FUND: TrendingUp,
  MEDIA_AGENCY: Megaphone,
  RISK_DESK: Shield,
  SYNERGY_HUB: Network,
};

function isAssetInSynergy(
  assetKey: TycoonAssetKey,
  synergies: KnowledgeTycoonState["activeSynergies"],
): boolean {
  if (synergies.includes("COMPOUND_ENGINE") && (assetKey === "VENTURE_FUND" || assetKey === "DATA_CENTER")) {
    return true;
  }
  if (synergies.includes("VIRAL_UNICORN") && (assetKey === "MEDIA_AGENCY" || assetKey === "RESEARCH_LAB")) {
    return true;
  }
  if (synergies.includes("CRISIS_PROFITEER") && (assetKey === "RISK_DESK" || assetKey === "VENTURE_FUND")) {
    return true;
  }
  return false;
}

export function KnowledgeTycoonHud({
  state,
  disabled = false,
  compact = false,
  onAction,
}: KnowledgeTycoonHudProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [mobileDrawer, setMobileDrawer] = useState<"SHOP" | "STRATEGY" | null>(null);
  const [desktopTab, setDesktopTab] = useState<"SHOP" | "STRATEGY">("SHOP");

  const target = Math.max(1, state.targetCoins);
  const playerPct = Math.min(100, Math.round((state.netWorth / target) * 100));
  const rivalPct = Math.min(100, Math.round((state.rival.netWorth / target) * 100));
  const marketMeta = TYCOON_MARKET_META[state.market.phase];
  const grantTarget = getGrantDiscountAssetKey(state);
  const totalAssetLevels = TYCOON_ASSET_ORDER.reduce((acc, k) => acc + state.assets[k], 0);
  const sprintWindow = state.totalQuestions >= 10 ? 3 : 2;
  const isIpoSprint =
    state.totalQuestions >= 4 &&
    state.totalQuestions - state.turnCount <= sprintWindow &&
    state.turnCount > 0;
  const disruptReady = state.rival.disruptCooldown === 0 && state.coins >= TYCOON_DISRUPT_COST;
  const hasStrategyAlert = state.contractOffers.length > 0 || disruptReady;
  const actionDisabled = disabled || state.outcome !== "PLAYING";

  async function runAction(key: string, payload: TycoonActionPayload) {
    if (!onAction || busyKey || actionDisabled) return;
    setBusyKey(key);
    try {
      await onAction(payload);
    } finally {
      setBusyKey(null);
    }
  }

  function renderShopGrid(gridClass: string) {
    return (
      <div className={gridClass}>
        {TYCOON_ASSET_ORDER.map((assetKey) => {
          const meta = TYCOON_ASSETS[assetKey];
          const level = state.assets[assetKey];
          const cost = getTycoonAssetCost(state, assetKey);
          const Icon = ASSET_ICONS[assetKey];
          const synergized = isAssetInSynergy(assetKey, state.activeSynergies);
          const isGrantDiscount = grantTarget === assetKey;
          const isBearDiscount = state.market.phase === "BEAR";
          const canAfford = cost !== null && state.coins >= cost;

          return (
            <div
              key={assetKey}
              className={`flex min-w-0 flex-col justify-between gap-2 rounded-lg border p-2.5 transition-colors ${
                synergized
                  ? "border-[#f59e0b]/60 bg-[#292110]/20 light:bg-[#fef6e4]/60"
                  : "border-line-strong bg-subtle/40"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <Icon
                      className={`h-3.5 w-3.5 shrink-0 ${
                        synergized ? "text-[#f59e0b]" : "text-brand dark:text-[#93bce8]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-bold text-ink">{meta.shortName}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1" aria-label={`Level ${level} of 3`}>
                    {[1, 2, 3].map((dot) => (
                      <span
                        key={dot}
                        className={`h-2 w-2 rounded-full ${
                          dot <= level ? "bg-[#f59e0b]" : "bg-line-strong"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-1 break-words text-[11px] leading-snug text-ink-muted">
                  {meta.description}
                </p>
              </div>

              <Button
                size="sm"
                variant={canAfford ? "secondary" : "outline"}
                disabled={actionDisabled || busyKey !== null || cost === null || !canAfford}
                onClick={() => runAction(`buy_${assetKey}`, { action: "buy_asset", assetKey })}
                className="min-h-11 w-full justify-between px-2.5 text-xs"
              >
                <span className="flex items-center gap-1 truncate">
                  {cost === null ? "MAXED" : `Lv.${level + 1}`}
                  {cost !== null && isGrantDiscount && (
                    <span className="rounded bg-[#285d49] px-1 py-0.5 text-[10px] font-bold text-white">
                      -40%
                    </span>
                  )}
                  {cost !== null && !isGrantDiscount && isBearDiscount && (
                    <span className="rounded bg-[#b91c1c]/80 px-1 py-0.5 text-[10px] font-bold text-white">
                      -25%
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-mono font-bold tabular-nums">
                  {cost === null ? "MAX" : `${cost}c`}
                </span>
              </Button>
            </div>
          );
        })}
      </div>
    );
  }

  function renderStrategyPanel(gridClass: string) {
    return (
      <div className={gridClass}>
        <div className="min-w-0 rounded-lg border border-line-strong bg-subtle/40 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Swords className="h-4 w-4 shrink-0 text-[#38bdf8]" aria-hidden="true" />
              <span className="truncate text-xs font-bold text-ink">{state.rival.name}</span>
            </div>
            <span className="font-mono text-xs font-bold text-ink tabular-nums">
              {state.rival.netWorth}c
              {state.rival.lastDelta !== 0 && (
                <span
                  className={`ml-1 text-[11px] ${
                    state.rival.lastDelta > 0 ? "text-[#38bdf8]" : "text-[#4ade80]"
                  }`}
                >
                  ({state.rival.lastDelta > 0 ? `+${state.rival.lastDelta}` : state.rival.lastDelta})
                </span>
              )}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-ink-muted">
            Sabotage cuts Rival valuation by 15% (220–450c) and reclaims +100c.
          </p>
          <Button
            size="sm"
            variant="outline"
            disabled={actionDisabled || busyKey !== null || !disruptReady}
            onClick={() => runAction("disrupt", { action: "market_disrupt" })}
            className="mt-2 min-h-11 w-full justify-between px-2.5 text-xs"
          >
            <span className="flex items-center gap-1.5 truncate">
              <Zap className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]" aria-hidden="true" />
              Market Disrupt
            </span>
            <span className="shrink-0 font-mono font-bold tabular-nums">
              {state.rival.disruptCooldown > 0
                ? `${state.rival.disruptCooldown}t CD`
                : `${TYCOON_DISRUPT_COST}c`}
            </span>
          </Button>
        </div>

        <div className="min-w-0 rounded-lg border border-line-strong bg-subtle/40 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
              <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#f59e0b]" aria-hidden="true" />
              {state.activeContract ? "Active Contract" : "Choose a Contract"}
            </span>
            {state.activeContract && (
              <Badge tone="amber">
                {state.activeContract.progress}/{state.activeContract.target}
              </Badge>
            )}
          </div>

          {state.activeContract ? (
            <div className="mt-2 space-y-2">
              <div>
                <p className="text-xs font-semibold text-ink">{state.activeContract.title}</p>
                <p className="text-[11px] text-ink-muted">{state.activeContract.description}</p>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full rounded-full bg-[#f59e0b] transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (state.activeContract.progress / Math.max(1, state.activeContract.target)) *
                          100,
                      ),
                    )}%`,
                  }}
                />
              </div>
              <p className="font-mono text-[11px] font-semibold text-[#f59e0b]">
                Reward: {state.activeContract.rewardLabel}
              </p>
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-1 gap-2">
              {state.contractOffers.map((offer) => (
                <button
                  key={offer.id}
                  type="button"
                  disabled={actionDisabled || busyKey !== null}
                  onClick={() =>
                    runAction(`contract_${offer.id}`, {
                      action: "select_contract",
                      contractId: offer.id,
                    })
                  }
                  className="flex min-h-11 w-full flex-col items-start justify-center rounded-lg border border-line-strong bg-surface px-3 py-2 text-left transition-colors hover:border-[#f59e0b] active:scale-[0.99] disabled:opacity-50"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-ink">{offer.title}</span>
                    <span className="shrink-0 font-mono text-[11px] font-bold text-[#f59e0b]">
                      {offer.rewardLabel}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[11px] text-ink-muted">{offer.description}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <Card className={`min-w-0 border-[#5c4820]/60 bg-surface/95 ${compact ? "p-3 sm:p-3.5" : "p-4"}`}>
        {/* Market Ticker Strip */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-line pb-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={MARKET_TONE[state.market.phase]}>
              <Activity className="h-3 w-3" aria-hidden="true" />
              {marketMeta.shortTag}
            </Badge>
            <span className="font-mono text-[11px] font-semibold text-ink-muted tabular-nums">
              {state.market.turnsLeft}t left
            </span>
            {state.effects.insiderRevealed && (
              <Badge tone="slate">Next: {TYCOON_MARKET_META[state.market.nextPhase].label}</Badge>
            )}
            {isIpoSprint && <Badge tone="red">IPO SPRINT +25%</Badge>}
          </div>
          <Badge tone="amber">{TYCOON_TIER_META[state.tier].label}</Badge>
        </div>

        <p className="mt-1.5 text-[11px] text-ink-muted">{marketMeta.effect}</p>

        {/* Cash & Net Worth Summary */}
        <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Coins className="h-4.5 w-4.5 shrink-0 text-[#f59e0b]" aria-hidden="true" />
            <span className="font-mono text-base font-bold text-ink tabular-nums sm:text-lg">
              {state.coins}c
            </span>
            <span className="text-[11px] text-ink-muted">cash</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
            <Target className="h-3.5 w-3.5 text-[#f59e0b]" aria-hidden="true" />
            <span className="font-bold text-ink">{state.netWorth}c</span>
            <span className="text-ink-muted">/ {state.targetCoins}c IPO</span>
          </div>
        </div>

        {/* Dual Valuation Race Bar */}
        <div className="mt-2 space-y-1.5">
          <div className="space-y-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-[#f59e0b] transition-all duration-300"
                style={{ width: `${playerPct}%` }}
              />
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-[#38bdf8] transition-all duration-300"
                style={{ width: `${rivalPct}%` }}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
            <span className="font-semibold text-[#f59e0b]">
              You: {state.netWorth}c ({playerPct}%)
            </span>
            <span className="font-semibold text-[#38bdf8]">
              {state.rival.name}: {state.rival.netWorth}c ({rivalPct}%)
            </span>
          </div>
        </div>

        {/* Synergies & Active Effects */}
        {(state.activeSynergies.length > 0 ||
          state.effects.riskShieldReady ||
          state.effects.rdBetActive ||
          state.effects.angelCutTurns > 0 ||
          state.effects.equityBonusPct > 0) && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {state.activeSynergies.map((syn) => (
              <Badge key={syn} tone="emerald">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {TYCOON_SYNERGY_META[syn].name}
              </Badge>
            ))}
            {state.effects.riskShieldReady && (
              <Badge tone="emerald">
                <Shield className="h-3 w-3" aria-hidden="true" />
                Shield Ready
              </Badge>
            )}
            {state.effects.rdBetActive && <Badge tone="blue">R&D Bet Active (+360c)</Badge>}
            {state.effects.angelCutTurns > 0 && (
              <Badge tone="amber">Angel Cut -20% ({state.effects.angelCutTurns}t)</Badge>
            )}
            {state.effects.equityBonusPct > 0 && (
              <Badge tone="emerald">+{state.effects.equityBonusPct}% IPO Equity</Badge>
            )}
          </div>
        )}

        {/* Last Turn Breakdown */}
        {state.lastBreakdown && (
          <div className="mt-2 flex flex-wrap gap-1">
            {state.lastBreakdown.answerCoins > 0 && (
              <span className="rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink tabular-nums">
                +{state.lastBreakdown.answerCoins}c Ans
              </span>
            )}
            {state.lastBreakdown.dividendCoins > 0 && (
              <span className="rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#38bdf8] tabular-nums">
                +{state.lastBreakdown.dividendCoins}c Div
              </span>
            )}
            {state.lastBreakdown.interestCoins > 0 && (
              <span className="rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#4ade80] tabular-nums">
                +{state.lastBreakdown.interestCoins}c Int
              </span>
            )}
            {state.lastBreakdown.contractBonus > 0 && (
              <span className="rounded border border-[#5c4820] bg-[#292110] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#f5d08a] tabular-nums">
                +{state.lastBreakdown.contractBonus}c Contract
              </span>
            )}
            {state.lastBreakdown.eventDelta > 0 && (
              <span className="rounded border border-brand/40 bg-brand-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink tabular-nums">
                +{state.lastBreakdown.eventDelta}c Event
              </span>
            )}
            {state.lastBreakdown.penaltyOrTax > 0 && (
              <span className="rounded border border-[#7f1d1d] bg-[#2b1215] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#fca5a5] tabular-nums">
                -{state.lastBreakdown.penaltyOrTax}c Risk/Tax
              </span>
            )}
          </div>
        )}

        {state.lastEvent && (
          <p className="mt-2 flex items-start gap-1.5 break-words text-xs font-medium text-ink-secondary">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f59e0b]" aria-hidden="true" />
            <span>{state.lastEvent.message}</span>
          </p>
        )}

        {/* Mobile/Tablet Segmented Drawer Buttons (collapsed by default on phone/tablet) */}
        <div className="mt-2.5 grid grid-cols-2 gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileDrawer((prev) => (prev === "SHOP" ? null : "SHOP"))}
            aria-expanded={mobileDrawer === "SHOP"}
            className={`inline-flex min-h-11 items-center justify-between gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors active:scale-[0.98] ${
              mobileDrawer === "SHOP"
                ? "border-[#f59e0b] bg-[#292110]/40 text-ink light:bg-[#fef6e4]"
                : "border-line-strong bg-subtle text-ink"
            }`}
          >
            <span className="truncate">Shop ({totalAssetLevels}/18)</span>
            {mobileDrawer === "SHOP" ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileDrawer((prev) => (prev === "STRATEGY" ? null : "STRATEGY"))}
            aria-expanded={mobileDrawer === "STRATEGY"}
            className={`inline-flex min-h-11 items-center justify-between gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors active:scale-[0.98] ${
              mobileDrawer === "STRATEGY"
                ? "border-[#38bdf8] bg-brand-soft text-ink"
                : "border-line-strong bg-subtle text-ink"
            }`}
          >
            <span className="flex min-w-0 items-center gap-1.5">
              {hasStrategyAlert && (
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#f59e0b]" aria-hidden="true" />
              )}
              <span className="truncate">Rival & Deals</span>
            </span>
            {mobileDrawer === "STRATEGY" ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Mobile/Tablet Drawer Body */}
        {mobileDrawer === "SHOP" && (
          <div className="mt-2.5 lg:hidden">
            {renderShopGrid("grid grid-cols-1 gap-2 sm:grid-cols-2")}
          </div>
        )}
        {mobileDrawer === "STRATEGY" && (
          <div className="mt-2.5 lg:hidden">
            {renderStrategyPanel("grid grid-cols-1 gap-2 sm:grid-cols-2")}
          </div>
        )}

        {/* Desktop/Laptop Tabbed Panel */}
        <div className="mt-3 hidden lg:block">
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-line bg-subtle/60 p-1">
            <button
              type="button"
              onClick={() => setDesktopTab("SHOP")}
              className={`min-h-11 rounded px-2.5 text-xs font-semibold transition-colors ${
                desktopTab === "SHOP"
                  ? "bg-surface text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              Empire Shop ({totalAssetLevels}/18)
            </button>
            <button
              type="button"
              onClick={() => setDesktopTab("STRATEGY")}
              className={`flex min-h-11 items-center justify-center gap-1.5 rounded px-2.5 text-xs font-semibold transition-colors ${
                desktopTab === "STRATEGY"
                  ? "bg-surface text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              {hasStrategyAlert && (
                <span className="h-2 w-2 shrink-0 rounded-full bg-[#f59e0b]" aria-hidden="true" />
              )}
              <span>Rival & Deals</span>
            </button>
          </div>

          <div className="mt-2.5">
            {desktopTab === "SHOP"
              ? renderShopGrid("grid grid-cols-2 gap-2")
              : renderStrategyPanel("grid grid-cols-1 gap-2")}
          </div>
        </div>
      </Card>

      {/* Boardroom Event Card — Always Visible When Triggered */}
      {state.pendingEvent && (
        <Card className="min-w-0 border-[#f59e0b] bg-[#292110]/30 p-3.5 light:bg-[#fef6e4]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <Sparkles className="h-4 w-4 shrink-0 text-[#f59e0b]" aria-hidden="true" />
              <h3 className="truncate font-display text-sm font-bold text-ink">
                {state.pendingEvent.title}
              </h3>
            </div>
            <Badge tone="amber">Boardroom</Badge>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
            {state.pendingEvent.description}
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
            {state.pendingEvent.choices.map((choice) => {
              const cantAfford = choice.cost !== undefined && state.coins < choice.cost;
              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={actionDisabled || busyKey !== null || cantAfford}
                  onClick={() =>
                    runAction(`event_${choice.id}`, {
                      action: "resolve_event",
                      choiceId: choice.id,
                    })
                  }
                  className="flex min-h-11 w-full flex-col items-start justify-center rounded-lg border border-line-strong bg-surface px-3 py-2 text-left transition-colors hover:border-[#f59e0b] active:scale-[0.99] disabled:opacity-50"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-bold text-ink">{choice.label}</span>
                    {choice.cost !== undefined && (
                      <span className="shrink-0 font-mono text-[11px] font-bold text-[#f59e0b]">
                        -{choice.cost}c
                      </span>
                    )}
                  </div>
                  <span className="mt-0.5 text-[11px] text-ink-muted">{choice.detail}</span>
                </button>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
