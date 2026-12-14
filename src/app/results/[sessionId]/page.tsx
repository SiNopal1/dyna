"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Anchor, Award, BookOpen, CheckCircle2, Coins, Droplets, Flame, FlaskConical, RotateCcw, Sparkles, Swords, Target, UserPlus, XCircle } from "lucide-react";
import { getOrCreateGuestToken } from "@/lib/guestToken";
import { calculateLevelProgress } from "@/lib/game-engine/progression";
import { parseBlankKeyValue } from "@/lib/game-engine/scoring";
import {
  ALCHEMIST_RANK_META,
  ALCHEMIST_TIER_META,
  SINGLE_PLAYER_MODES,
  TYCOON_SYNERGY_META,
  TYCOON_TIER_META,
  type AlchemistRank,
  type PotionTier,
  type SinglePlayerModeKey,
  type TycoonSynergyKey,
  type TycoonTier,
} from "@/lib/game-engine/modes";
import { SaveTheShipVisual } from "@/components/gameplay/SaveTheShipVisual";
import { Badge, Card } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { LatexText } from "@/components/ui/LatexText";

interface AnswerReview {
  questionId: string;
  prompt: string;
  type: string;
  options: Array<{ id: string; text: string }>;
  correctOptionIds: string[];
  selectedOptionIds: string[];
  explanation: string;
  correctnessRatio: number;
  isCorrect: boolean;
  pointsAwarded: number;
  responseTimeMs: number;
}

interface SessionResultsData {
  sessionId: string;
  bankId: string;
  bankTitle: string;
  gameMode?: SinglePlayerModeKey;
  modeState?: {
    version?: number;
    outcome?: "PLAYING" | "WON" | "LOST" | "COMPLETED";
    questionsAnswered?: number;
    cycle?: number;
    bossName?: string;
    bossHp?: number;
    maxBossHp?: number;
    hullIntegrity?: number;
    waterLevel?: number;
    netWorth?: number;
    targetCoins?: number;
    coins?: number;
    investedValue?: number;
    tier?: TycoonTier;
    activeSynergies?: TycoonSynergyKey[];
    rival?: { name: string; netWorth: number };
    gold?: number;
    targetGold?: number;
    rank?: AlchemistRank;
    bestMythicChain?: number;
    tiers?: Partial<Record<PotionTier, number>>;
  };
  isGuest: boolean;
  totalScore: number;
  totalQuestions: number;
  correctCount: number;
  partialCount: number;
  incorrectCount: number;
  accuracyPercent: number;
  avgResponseMs: number;
  highestStreak: number;
  xpEarned: number;
  profile: { username: string; totalXp: number; level: number } | null;
  answers: AnswerReview[];
}

const REVIEW_PAGE_SIZE = 8;

export default function ResultsPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [data, setData] = useState<SessionResultsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    async function load() {
      const guestToken = getOrCreateGuestToken();
      const res = await fetch(`/api/v1/sessions/${sessionId}/results`, {
        headers: { "x-guest-token": guestToken },
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not load session results");
        return;
      }
      setData(json);
    }
    load();
  }, [sessionId]);

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card>
          <p className="text-sm text-[#b91c1c] dark:text-[#fca5a5]">{error}</p>
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Card className="py-10 text-center text-sm text-ink-secondary">
          Loading session results...
        </Card>
      </div>
    );
  }

  const needsReview = data.answers.filter((a) => !a.isCorrect);
  const levelProgress = data.profile ? calculateLevelProgress(data.profile.totalXp) : null;
  const modeMeta = SINGLE_PLAYER_MODES.find((m) => m.key === data.gameMode);
  const modeOutcome = data.modeState?.outcome;
  const totalPages = Math.max(1, Math.ceil(data.answers.length / REVIEW_PAGE_SIZE));
  const pagedAnswers = data.answers.slice(
    (page - 1) * REVIEW_PAGE_SIZE,
    page * REVIEW_PAGE_SIZE,
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Card className="shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="emerald">Session Complete</Badge>
              {data.gameMode && data.gameMode !== "CLASSIC" && modeMeta && (
                <Badge tone="blue">{modeMeta.name}</Badge>
              )}
              {modeOutcome === "WON" && <Badge tone="emerald">Victory (+25 Bonus XP)</Badge>}
              {modeOutcome === "LOST" && <Badge tone="red">Defeat</Badge>}
              {data.gameMode === "ENDLESS" && (
                <Badge tone="amber">
                  Endless Run Finished ({data.totalQuestions} Answered)
                </Badge>
              )}
            </div>
            <h1 className="mt-2.5 break-words font-display text-2xl font-bold text-ink sm:text-3xl">
              {data.bankTitle}
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Review your performance and revisit any missed concepts below.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.bankId && (
              <Link
                href={`/play/${data.bankId}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Play Again
              </Link>
            )}
            <Link
              href="/explore"
              className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
            >
              Browse Public Banks
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
            <p className="text-xs font-medium text-ink-muted">Total Score</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {data.totalScore}
            </p>
          </div>
          <div className="rounded-lg border border-[#bbf7d0] bg-[#ecfdf3] p-3.5 dark:border-[#166534] dark:bg-[#0f291c]">
            <p className="text-xs font-medium text-[#15803d] dark:text-[#4ade80]">Accuracy</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#14532d] dark:text-[#bbf7d0] tabular-nums">
              {data.accuracyPercent}%
            </p>
          </div>
          <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
            <p className="text-xs font-medium text-ink-muted">Correct / Missed</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {data.correctCount}/{data.incorrectCount}
              {data.partialCount > 0 ? (
                <span className="ml-1 text-xs font-semibold text-signal">
                  (+{data.partialCount}p)
                </span>
              ) : null}
            </p>
          </div>
          <div className="rounded-lg border border-signal/30 bg-signal-soft p-3.5">
            <p className="text-xs font-medium text-signal">Best Streak</p>
            <p className="mt-1 flex items-center gap-1 font-mono text-2xl font-bold text-signal tabular-nums">
              <Flame className="h-5 w-5" aria-hidden="true" />
              {data.highestStreak}
            </p>
          </div>
          <div className="rounded-lg border border-line bg-subtle/60 p-3.5 col-span-2 sm:col-span-1">
            <p className="text-xs font-medium text-ink-muted">Avg Response</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {(data.avgResponseMs / 1000).toFixed(1)}s
            </p>
          </div>
        </div>

        {data.isGuest ? (
          <div className="mt-5 flex flex-col gap-3 rounded-lg border border-brand/25 bg-brand-soft p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-sm text-ink">
              <UserPlus className="h-5 w-5 shrink-0 text-brand dark:text-[#93bce8]" aria-hidden="true" />
              <span>
                You played as a <strong>Guest</strong>. Create an account to earn persistent XP,
                level up, and save gameplay history.
              </span>
            </div>
            <Link
              href="/register"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink hover:bg-brand-hover"
            >
              Create free account
            </Link>
          </div>
        ) : (
          levelProgress && (
            <div className="mt-5 rounded-lg border border-[#bbf7d0] bg-[#ecfdf3] p-4 dark:border-[#166534] dark:bg-[#0f291c]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-[#14532d] dark:text-[#bbf7d0]">
                  <Award className="h-5 w-5 text-[#15803d] dark:text-[#4ade80]" />
                  <span className="font-mono">+{data.xpEarned} XP Earned</span>
                  <Badge tone="blue">Level {levelProgress.level}</Badge>
                </div>
                <span className="font-mono text-xs font-semibold text-[#15803d] dark:text-[#4ade80] tabular-nums">
                  {levelProgress.xpIntoCurrentLevel} / {levelProgress.xpRequiredForNextLevel} XP to
                  Lv.{levelProgress.level + 1}
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#bbf7d0] dark:bg-[#14532d]">
                <div
                  className="h-full rounded-full bg-[#15803d] dark:bg-[#4ade80]"
                  style={{ width: `${levelProgress.progressPercent}%` }}
                />
              </div>
            </div>
          )
        )}
      </Card>

      {data.gameMode === "SAVE_THE_SHIP" &&
        typeof data.modeState?.hullIntegrity === "number" &&
        typeof data.modeState?.waterLevel === "number" && (
          <Card className="border-brand/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Anchor className="h-5 w-5 text-brand dark:text-[#93bce8]" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-ink">
                  Final Ship Condition
                </h2>
              </div>
              {modeOutcome === "WON" && <Badge tone="emerald">Ship Saved</Badge>}
              {modeOutcome === "LOST" && <Badge tone="red">Ship Sank</Badge>}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,340px)_minmax(0,1fr)] sm:items-center">
              <SaveTheShipVisual
                hullIntegrity={data.modeState.hullIntegrity}
                waterLevel={data.modeState.waterLevel}
                outcome={modeOutcome === "WON" || modeOutcome === "LOST" ? modeOutcome : "PLAYING"}
              />

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-1">
                <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
                  <p className="text-xs font-medium text-ink-muted">Final Hull Integrity</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                    {data.modeState.hullIntegrity}%
                  </p>
                </div>
                <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
                  <p className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                    <Droplets className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden="true" />
                    Final Water Level
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                    {data.modeState.waterLevel}%
                  </p>
                </div>
              </div>
            </div>
          </Card>
        )}

      {data.gameMode === "KNOWLEDGE_TYCOON" && data.modeState?.version === 2 && (
        <Card className="border-[#5c4820]/60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-[#f59e0b]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-ink">
                Knowledge Tycoon Empire Summary
              </h2>
            </div>
            {data.modeState.tier && (
              <Badge tone="amber">Tier: {TYCOON_TIER_META[data.modeState.tier].label}</Badge>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Target className="h-3.5 w-3.5 text-[#f59e0b]" aria-hidden="true" />
                Final Net Worth
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                {data.modeState.netWorth ?? 0}c
                <span className="ml-1.5 text-xs font-normal text-ink-muted">
                  / {data.modeState.targetCoins ?? 1800}c IPO
                </span>
              </p>
            </div>

            <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Swords className="h-3.5 w-3.5 text-[#38bdf8]" aria-hidden="true" />
                {data.modeState.rival?.name ?? "Rival AI"} Valuation
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                {data.modeState.rival?.netWorth ?? 0}c
              </p>
            </div>

            <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Sparkles className="h-3.5 w-3.5 text-[#4ade80]" aria-hidden="true" />
                Active Synergies
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {data.modeState.activeSynergies && data.modeState.activeSynergies.length > 0 ? (
                  data.modeState.activeSynergies.map((syn) => (
                    <Badge key={syn} tone="emerald">
                      {TYCOON_SYNERGY_META[syn].name}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-ink-muted">None unlocked</span>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {data.gameMode === "ALCHEMIST" && typeof data.modeState?.gold === "number" && (
        <Card className="border-[#285d49]/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical
                className="h-5 w-5 text-[#4ade80] light:text-[#1d4738]"
                aria-hidden="true"
              />
              <h2 className="font-display text-lg font-bold text-ink">
                Alchemist Apothecary Summary
              </h2>
            </div>
            {data.modeState.rank && (
              <Badge tone="emerald">
                Rank: {ALCHEMIST_RANK_META[data.modeState.rank]?.label ?? data.modeState.rank}
              </Badge>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Coins className="h-3.5 w-3.5 text-[#f59e0b]" aria-hidden="true" />
                Final Gold Earned
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                {data.modeState.gold}g
                <span className="ml-1.5 text-xs font-normal text-ink-muted">
                  / {data.modeState.targetGold ?? 500}g goal
                </span>
              </p>
            </div>

            <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <Sparkles className="h-3.5 w-3.5 text-[#f59e0b]" aria-hidden="true" />
                Best Mythic Chain
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                {data.modeState.bestMythicChain ?? 0}×
              </p>
            </div>

            <div className="rounded-lg border border-line bg-subtle/60 p-3.5">
              <p className="text-xs font-medium text-ink-muted">Potions Brewed</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(["MYTHIC", "EPIC", "RARE", "COMMON", "FIZZLED"] as const).map((tier) => (
                  <Badge key={tier} tone={tier === "MYTHIC" ? "amber" : tier === "FIZZLED" ? "slate" : "emerald"}>
                    {ALCHEMIST_TIER_META[tier].shortLabel}: {data.modeState?.tiers?.[tier] ?? 0}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {needsReview.length > 0 && (
        <Card className="border-signal/40">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-signal" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">
              Questions That Need Further Review ({needsReview.length})
            </h2>
          </div>
          <div className="mt-4 space-y-3">
            {needsReview.map((item, idx) => (
              <div
                key={`${item.questionId}-${idx}`}
                className="rounded-lg border border-signal/30 bg-signal-soft/50 p-4 text-sm"
              >
                <p className="font-semibold text-ink">
                  <LatexText text={item.prompt} />
                </p>
                <p className="mt-2 text-xs font-medium text-[#15803d] dark:text-[#4ade80]">
                  <strong>Correct answer:</strong>{" "}
                  {item.type === "SHORT_ANSWER"
                    ? item.options.map((o, optIdx) => {
                        const targetEntry = item.correctOptionIds
                          .map(parseBlankKeyValue)
                          .find((p) => p?.id === o.id);
                        return (
                          <span key={o.id}>
                            {optIdx > 0 ? ", " : null}
                            <LatexText text={o.text} inline /> ={" "}
                            <span className="font-mono">{targetEntry?.rawValue ?? "?"}</span>
                          </span>
                        );
                      })
                    : item.options
                        .filter((o) => item.correctOptionIds.includes(o.id))
                        .map((o, optIdx) => (
                          <span key={o.id}>
                            {optIdx > 0 ? ", " : null}
                            <LatexText text={o.text} inline />
                          </span>
                        ))}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  <strong>Explanation:</strong> <LatexText text={item.explanation} />
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <h2 className="font-display text-lg font-bold text-ink">Full Question Breakdown</h2>
        <div className="mt-4 space-y-3">
          {pagedAnswers.map((item, idx) => (
            <div
              key={`${item.questionId}-${idx}`}
              className="rounded-lg border border-line bg-subtle/40 p-4 text-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {item.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d] dark:text-[#4ade80]" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#b91c1c] dark:text-[#fca5a5]" />
                  )}
                  <span className="font-semibold text-ink">
                    <LatexText text={item.prompt} />
                  </span>
                </div>
                <span className="shrink-0 rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-xs font-semibold text-ink-secondary tabular-nums">
                  +{item.pointsAwarded} pts
                </span>
              </div>
              <p className="mt-2 pl-6.5 text-xs leading-relaxed text-ink-secondary">
                <LatexText text={item.explanation} />
              </p>
            </div>
          ))}
        </div>
        <div className="mt-5">
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={data.answers.length}
            pageSize={REVIEW_PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      </Card>
    </div>
  );
}
