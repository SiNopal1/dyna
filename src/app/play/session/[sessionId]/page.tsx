"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flag,
  Flame,
  Info,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import { getOrCreateGuestToken } from "@/lib/guestToken";
import type { SuperpowerKey, SuperpowerState } from "@/lib/game-engine/gameConfig";
import { createInitialSuperpowerState } from "@/lib/game-engine/superpowers";
import {
  SINGLE_PLAYER_MODES,
  type AlchemistActionPayload,
  type EndlessModeState,
  type SinglePlayerModeKey,
  type TycoonActionPayload,
} from "@/lib/game-engine/modes";
import { QuestionCard, type SanitizedQuestion } from "@/components/gameplay/QuestionCard";
import { EndlessScrollFeed, type EndlessSlide } from "@/components/gameplay/EndlessScrollFeed";
import { SinglePlayerModeHud } from "@/components/gameplay/SinglePlayerModeHud";
import { SuperpowerBar } from "@/components/gameplay/SuperpowerBar";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LatexText } from "@/components/ui/LatexText";

interface FeedbackPayload {
  isCorrect: boolean;
  isPartial: boolean;
  correctnessRatio: number;
  correctOptionIds: string[];
  explanation: string;
  basePoints: number;
  speedBonus: number;
  streakMultiplier: number;
  superpowerMultiplier: number;
  pointsAwarded: number;
  streakAfter: number;
  activeSuperpowers: SuperpowerKey[];
  completed: boolean;
  gameMode?: SinglePlayerModeKey;
  modeState?: unknown;
  nextQuestion: SanitizedQuestion | null;
}

export default function SinglePlayerSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const router = useRouter();

  const [bankTitle, setBankTitle] = useState("");
  const [question, setQuestion] = useState<SanitizedQuestion | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(1);
  const [totalScore, setTotalScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLimitSec, setTimeLimitSec] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [superpowerState, setSuperpowerState] = useState<SuperpowerState>(
    createInitialSuperpowerState(),
  );
  const [gameMode, setGameMode] = useState<SinglePlayerModeKey>("CLASSIC");
  const [modeState, setModeState] = useState<unknown>({});

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [shortAnswerValues, setShortAnswerValues] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<FeedbackPayload | null>(null);
  const [endlessSlides, setEndlessSlides] = useState<EndlessSlide[]>([]);
  const [activeEndlessTurn, setActiveEndlessTurn] = useState<number>(0);
  const [startedTimerTurn, setStartedTimerTurn] = useState<number | null>(null);
  const scrollToTurnRef = useRef<((turnIndex: number) => void) | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSession = useCallback(async () => {
    const guestToken = getOrCreateGuestToken();
    const res = await fetch(`/api/v1/sessions/${sessionId}`, {
      headers: { "x-guest-token": guestToken },
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not load session");
      setLoading(false);
      return;
    }

    if (json.status === "COMPLETED") {
      router.replace(`/results/${sessionId}`);
      return;
    }

    setBankTitle(json.bankTitle || "");
    setQuestion(json.question);
    setCurrentIndex(json.currentIndex);
    setTotalQuestions(json.totalQuestions);
    setTotalScore(json.totalScore);
    setStreak(json.currentStreak);
    setSuperpowerState(json.superpowerState);
    const loadedMode = (json.gameMode as SinglePlayerModeKey) || "CLASSIC";
    setGameMode(loadedMode);
    setModeState(json.modeState || {});
    if (loadedMode === "ENDLESS" && json.question) {
      const initialCycle = (json.modeState as EndlessModeState | null)?.cycle ?? 1;
      setEndlessSlides([
        {
          turnIndex: json.currentIndex,
          cycle: initialCycle,
          question: json.question,
          selectedIds: [],
          shortAnswerValues: {},
          feedback: null,
        },
      ]);
      setActiveEndlessTurn(json.currentIndex);
      setStartedTimerTurn(json.currentIndex);
    }
    const tl = json.config?.timeLimitSeconds ?? 0;
    setTimeLimitSec(tl);
    if (tl > 0 && json.questionStartedAt) {
      const elapsed = (Date.now() - new Date(json.questionStartedAt).getTime()) / 1000;
      setSecondsLeft(Math.max(0, Math.ceil(tl - elapsed)));
    } else {
      setSecondsLeft(null);
    }
    setLoading(false);
  }, [sessionId, router]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const activeEndlessSlide =
    gameMode === "ENDLESS"
      ? endlessSlides.find((s) => s.turnIndex === activeEndlessTurn) ?? null
      : null;

  useEffect(() => {
    if (timeLimitSec <= 0 || loading) return;
    if (gameMode === "ENDLESS") {
      if (
        !activeEndlessSlide ||
        activeEndlessSlide.feedback ||
        activeEndlessTurn !== startedTimerTurn
      ) {
        return;
      }
    } else if (feedback || !question) {
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev === null) return null;
        return Math.max(0, prev - 1);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [
    timeLimitSec,
    feedback,
    loading,
    question,
    gameMode,
    activeEndlessSlide,
    activeEndlessTurn,
    startedTimerTurn,
  ]);

  const handleSubmit = useCallback(async () => {
    if (!question || submitting || feedback) return;
    setSubmitting(true);
    setError(null);
    try {
      const guestToken = getOrCreateGuestToken();
      const payloadOptionIds =
        question.type === "SHORT_ANSWER"
          ? question.options.map((opt) => `${opt.id}:${(shortAnswerValues[opt.id] ?? "").trim()}`)
          : selectedIds;

      const res = await fetch(`/api/v1/sessions/${sessionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          selectedOptionIds: payloadOptionIds,
          guestToken,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to submit answer");
        return;
      }
      if (question.type === "SHORT_ANSWER") {
        setSelectedIds(payloadOptionIds);
      }
      setFeedback(json);
      setTotalScore(json.totalScore);
      setStreak(json.streakAfter);
      setSuperpowerState(json.superpowerState);
      if (json.gameMode) setGameMode(json.gameMode);
      if (json.modeState !== undefined) setModeState(json.modeState);
    } catch {
      setError("Network error while submitting answer.");
    } finally {
      setSubmitting(false);
    }
  }, [question, submitting, feedback, sessionId, selectedIds, shortAnswerValues]);

  const handleAdvance = useCallback(() => {
    if (!feedback) return;
    if (feedback.completed || !feedback.nextQuestion) {
      router.push(`/results/${sessionId}`);
      return;
    }
    setQuestion(feedback.nextQuestion);
    setCurrentIndex((i) => i + 1);
    setSelectedIds([]);
    setShortAnswerValues({});
    setFeedback(null);
    setSecondsLeft(timeLimitSec > 0 ? timeLimitSec : null);
  }, [feedback, router, sessionId, timeLimitSec]);

  const handleEndlessToggleOption = useCallback((turnIndex: number, optId: string) => {
    setEndlessSlides((prev) =>
      prev.map((slide) => {
        if (slide.turnIndex !== turnIndex || slide.feedback) return slide;
        if (slide.question.type === "MULTIPLE_SELECTION") {
          const nextSelected = slide.selectedIds.includes(optId)
            ? slide.selectedIds.filter((x) => x !== optId)
            : [...slide.selectedIds, optId];
          return { ...slide, selectedIds: nextSelected };
        }
        return { ...slide, selectedIds: [optId] };
      }),
    );
  }, []);

  const handleEndlessShortAnswerChange = useCallback(
    (turnIndex: number, blankId: string, value: string) => {
      setEndlessSlides((prev) =>
        prev.map((slide) => {
          if (slide.turnIndex !== turnIndex || slide.feedback) return slide;
          return {
            ...slide,
            shortAnswerValues: {
              ...(slide.shortAnswerValues ?? {}),
              [blankId]: value,
            },
          };
        }),
      );
    },
    [],
  );

  const handleEndlessSubmit = useCallback(
    async (turnIndex: number) => {
      const targetSlide = endlessSlides.find((s) => s.turnIndex === turnIndex);
      if (!targetSlide || targetSlide.feedback || submitting) return;
      setSubmitting(true);
      setError(null);
      try {
        const guestToken = getOrCreateGuestToken();
        const payloadOptionIds =
          targetSlide.question.type === "SHORT_ANSWER"
            ? targetSlide.question.options.map(
                (opt) => `${opt.id}:${(targetSlide.shortAnswerValues?.[opt.id] ?? "").trim()}`,
              )
            : targetSlide.selectedIds;

        const res = await fetch(`/api/v1/sessions/${sessionId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: targetSlide.question.id,
            selectedOptionIds: payloadOptionIds,
            guestToken,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Failed to submit answer");
          return;
        }

        setTotalScore(json.totalScore);
        setStreak(json.streakAfter);
        setSuperpowerState(json.superpowerState);
        if (json.gameMode) setGameMode(json.gameMode);
        if (json.modeState !== undefined) setModeState(json.modeState);
        setSecondsLeft(null);

        const nextTurnIndex =
          typeof json.currentIndex === "number" ? json.currentIndex : turnIndex + 1;
        const nextCycle =
          (json.modeState as EndlessModeState | null)?.cycle ?? targetSlide.cycle;

        setEndlessSlides((prev) => {
          const updated = prev.map((s) =>
            s.turnIndex === turnIndex
              ? {
                  ...s,
                  selectedIds:
                    targetSlide.question.type === "SHORT_ANSWER"
                      ? payloadOptionIds
                      : s.selectedIds,
                  feedback: {
                    isCorrect: json.isCorrect,
                    isPartial: json.isPartial,
                    correctnessRatio: json.correctnessRatio,
                    correctOptionIds: json.correctOptionIds,
                    explanation: json.explanation,
                    basePoints: json.basePoints,
                    speedBonus: json.speedBonus,
                    streakMultiplier: json.streakMultiplier,
                    superpowerMultiplier: json.superpowerMultiplier,
                    pointsAwarded: json.pointsAwarded,
                    streakAfter: json.streakAfter,
                  },
                }
              : s,
          );

          if (json.nextQuestion) {
            const alreadyAppended = updated.some((s) => s.turnIndex === nextTurnIndex);
            if (!alreadyAppended) {
              updated.push({
                turnIndex: nextTurnIndex,
                cycle: nextCycle,
                question: json.nextQuestion,
                selectedIds: [],
                shortAnswerValues: {},
                feedback: null,
              });
            }
          }

          return updated;
        });
      } catch {
        setError("Network error while submitting answer.");
      } finally {
        setSubmitting(false);
      }
    },
    [endlessSlides, submitting, sessionId],
  );

  const handleActiveEndlessTurnChange = useCallback(
    (turnIndex: number) => {
      setActiveEndlessTurn(turnIndex);
      setCurrentIndex(turnIndex);

      const target = endlessSlides.find((s) => s.turnIndex === turnIndex);
      if (target && !target.feedback && startedTimerTurn !== turnIndex) {
        setStartedTimerTurn(turnIndex);
        if (timeLimitSec > 0) {
          setSecondsLeft(timeLimitSec);
        }
      }

      if (
        endlessSlides.length > 35 &&
        endlessSlides[endlessSlides.length - 1]?.turnIndex === turnIndex
      ) {
        setEndlessSlides((prev) => (prev.length > 35 ? prev.slice(-30) : prev));
      }
    },
    [endlessSlides, startedTimerTurn, timeLimitSec],
  );

  useEffect(() => {
    if (secondsLeft !== 0 || submitting) return;
    if (gameMode === "ENDLESS") {
      if (
        activeEndlessSlide &&
        !activeEndlessSlide.feedback &&
        activeEndlessTurn === startedTimerTurn
      ) {
        handleEndlessSubmit(activeEndlessSlide.turnIndex);
      }
      return;
    }
    if (!feedback && question) {
      handleSubmit();
    }
  }, [
    secondsLeft,
    feedback,
    submitting,
    question,
    handleSubmit,
    gameMode,
    activeEndlessSlide,
    activeEndlessTurn,
    startedTimerTurn,
    handleEndlessSubmit,
  ]);

  function handleToggleOption(optId: string) {
    if (!question || feedback) return;
    if (question.type === "MULTIPLE_SELECTION") {
      setSelectedIds((prev) =>
        prev.includes(optId) ? prev.filter((x) => x !== optId) : [...prev, optId],
      );
    } else {
      setSelectedIds([optId]);
    }
  }

  function handleShortAnswerChange(blankId: string, value: string) {
    if (!question || feedback) return;
    setShortAnswerValues((prev) => ({ ...prev, [blankId]: value }));
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const targetEl = e.target as HTMLElement | null;
      const isTypingInField =
        targetEl?.tagName === "INPUT" ||
        targetEl?.tagName === "TEXTAREA" ||
        targetEl?.isContentEditable;

      if (gameMode === "ENDLESS") {
        const pos = endlessSlides.findIndex((s) => s.turnIndex === activeEndlessTurn);
        const currentSlide = pos >= 0 ? endlessSlides[pos] : null;
        if (!currentSlide) return;

        if (currentSlide.feedback) {
          if (e.key === "Enter" || e.key === "ArrowDown") {
            const nextSlide = endlessSlides[pos + 1];
            if (nextSlide) {
              e.preventDefault();
              scrollToTurnRef.current?.(nextSlide.turnIndex);
            }
          } else if (e.key === "ArrowUp") {
            const prevSlide = endlessSlides[pos - 1];
            if (prevSlide) {
              e.preventDefault();
              scrollToTurnRef.current?.(prevSlide.turnIndex);
            }
          }
          return;
        }

        if (isTypingInField || currentSlide.question.type === "SHORT_ANSWER") {
          return;
        }

        if (e.key === "ArrowUp") {
          const prevSlide = endlessSlides[pos - 1];
          if (prevSlide) {
            e.preventDefault();
            scrollToTurnRef.current?.(prevSlide.turnIndex);
          }
          return;
        }

        const num = Number(e.key);
        if (num >= 1 && num <= currentSlide.question.options.length) {
          handleEndlessToggleOption(currentSlide.turnIndex, currentSlide.question.options[num - 1].id);
        } else if (e.key === "Enter" && currentSlide.selectedIds.length > 0) {
          e.preventDefault();
          handleEndlessSubmit(currentSlide.turnIndex);
        }
        return;
      }

      if (!question) return;
      if (feedback) {
        if (e.key === "Enter") {
          e.preventDefault();
          handleAdvance();
        }
        return;
      }
      if (isTypingInField || question.type === "SHORT_ANSWER") {
        return;
      }
      const num = Number(e.key);
      if (num >= 1 && num <= question.options.length) {
        handleToggleOption(question.options[num - 1].id);
      } else if (e.key === "Enter" && selectedIds.length > 0) {
        e.preventDefault();
        handleSubmit();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    gameMode,
    endlessSlides,
    activeEndlessTurn,
    handleEndlessToggleOption,
    handleEndlessSubmit,
    question,
    feedback,
    selectedIds,
    handleSubmit,
    handleAdvance,
  ]);

  async function handleActivateSuperpower(power: SuperpowerKey) {
    setError(null);
    const guestToken = getOrCreateGuestToken();
    const res = await fetch(`/api/v1/sessions/${sessionId}/superpower`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ power, guestToken }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not activate superpower");
      return;
    }
    setSuperpowerState(json.superpowerState);
  }

  async function handleTycoonAction(payload: TycoonActionPayload) {
    setError(null);
    const guestToken = getOrCreateGuestToken();
    const res = await fetch(`/api/v1/sessions/${sessionId}/mode-action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, guestToken }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not perform Tycoon action");
      return;
    }
    if (json.modeState !== undefined) setModeState(json.modeState);
  }

  async function handleAlchemistAction(payload: AlchemistActionPayload) {
    setError(null);
    const guestToken = getOrCreateGuestToken();
    const res = await fetch(`/api/v1/sessions/${sessionId}/mode-action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, guestToken }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not perform Alchemist action");
      return;
    }
    if (json.modeState !== undefined) setModeState(json.modeState);
  }

  async function handleFinishEndless() {
    if (finishing) return;
    setFinishing(true);
    setError(null);
    try {
      const guestToken = getOrCreateGuestToken();
      const res = await fetch(`/api/v1/sessions/${sessionId}/mode-action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "finish_endless", guestToken }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not finish endless run");
        setFinishing(false);
        return;
      }
      router.push(`/results/${sessionId}`);
    } catch {
      setError("Network error while finishing endless run.");
      setFinishing(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <Card className="py-10 text-center text-sm text-ink-secondary">
          Loading quiz session...
        </Card>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Card>
          <p className="text-sm text-[#b91c1c] dark:text-[#fca5a5]">
            {error || "Question unavailable."}
          </p>
        </Card>
      </div>
    );
  }

  const isEndless = gameMode === "ENDLESS";
  const endlessState = isEndless ? (modeState as EndlessModeState | null) : null;
  const progressPct = isEndless
    ? 100
    : Math.round(((currentIndex + (feedback ? 1 : 0)) / totalQuestions) * 100);
  const modeMeta = SINGLE_PLAYER_MODES.find((m) => m.key === gameMode);
  const isSpecialMode = gameMode !== "CLASSIC" && !isEndless;

  const feedbackBanner = feedback ? (
    <Card
      className={`shrink-0 p-3 sm:p-4 ${
        feedback.isCorrect
          ? "border-[#15803d] bg-[#ecfdf3] dark:border-[#166534] dark:bg-[#0f291c]"
          : feedback.isPartial
            ? "border-[#d97706] bg-[#fffbeb] dark:border-[#78350f] dark:bg-[#2b200c]"
            : "border-[#b91c1c] bg-[#fef2f2] dark:border-[#7f1d1d] dark:bg-[#2d1215]"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-2.5">
          {feedback.isCorrect ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d] dark:text-[#4ade80]" />
          ) : feedback.isPartial ? (
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#b45309] dark:text-[#fbbf24]" />
          ) : (
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#b91c1c] dark:text-[#fca5a5]" />
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-bold text-ink">
                {feedback.isCorrect
                  ? question.type === "SHORT_ANSWER"
                    ? "Exact Match! (+50% Bonus)"
                    : "Correct!"
                  : feedback.isPartial
                    ? question.type === "SHORT_ANSWER"
                      ? `Close! (${Math.round(feedback.correctnessRatio * 100)}% accuracy)`
                      : `Partially Correct (${Math.round(feedback.correctnessRatio * 100)}%)`
                    : "Incorrect"}
              </h3>
              <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-ink tabular-nums">
                +{feedback.pointsAwarded} pts
              </span>
              {feedback.speedBonus > 0 && (
                <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-[#15803d] dark:text-[#4ade80] tabular-nums">
                  Speed +{feedback.speedBonus}
                </span>
              )}
              <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary tabular-nums">
                ×{feedback.streakMultiplier.toFixed(1)}
              </span>
              {feedback.superpowerMultiplier > 1 && (
                <span className="rounded border border-signal/40 bg-signal-soft px-2 py-0.5 font-mono text-[11px] font-bold text-signal tabular-nums">
                  Power ×{feedback.superpowerMultiplier}
                </span>
              )}
            </div>
            <p className="mt-1 break-words text-xs leading-relaxed text-ink-secondary sm:text-sm">
              <LatexText text={feedback.explanation} />
            </p>
          </div>
        </div>

        <Button onClick={handleAdvance} size="md" className="min-h-11 w-full shrink-0 sm:w-auto">
          {!isEndless && feedback.completed ? "View Results" : "Next Question"}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </Card>
  ) : null;

  return (
    <div className="fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-canvas pb-[env(safe-area-inset-bottom)]">
      <header className="relative z-10 shrink-0 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-1.5 sm:gap-3 sm:px-5 sm:py-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <Link
              href="/explore"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-line-strong bg-subtle text-ink-secondary transition-colors hover:text-ink active:scale-[0.98]"
              title="Exit quiz"
              aria-label="Exit quiz"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <p className="truncate text-xs font-medium text-ink-muted">{bankTitle}</p>
                {(isSpecialMode || isEndless) && modeMeta && (
                  <span className="hidden shrink-0 sm:inline-flex">
                    <Badge tone="blue">{modeMeta.name}</Badge>
                  </span>
                )}
                {isEndless && endlessState && endlessState.cycle > 1 && (
                  <span className="hidden shrink-0 sm:inline-flex">
                    <Badge tone="amber">Cycle {endlessState.cycle}</Badge>
                  </span>
                )}
              </div>
              <p className="font-display text-sm font-bold text-ink">
                Q{" "}
                <span className="font-mono text-brand dark:text-[#93bce8]">{currentIndex + 1}</span>{" "}
                <span className="font-sans text-xs font-normal text-ink-muted">
                  {isEndless ? "· ∞" : `/ ${totalQuestions}`}
                </span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {secondsLeft !== null && (
              <div
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-xs font-bold tabular-nums sm:px-2.5 sm:text-sm ${
                  secondsLeft <= 5
                    ? "border-[#b91c1c] bg-[#fef2f2] text-[#b91c1c] dark:border-[#991b1b] dark:bg-[#2d1215] dark:text-[#fca5a5]"
                    : "border-line bg-subtle text-ink"
                }`}
              >
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                {secondsLeft}s
              </div>
            )}
            <div className="inline-flex items-center gap-1 rounded-lg border border-signal/30 bg-signal-soft px-2 py-1 font-mono text-xs font-bold text-signal tabular-nums sm:px-2.5 sm:text-sm">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {streak}
            </div>
            <div className="inline-flex items-center gap-1 rounded-lg border border-line bg-subtle px-2 py-1 font-mono text-xs font-bold text-ink tabular-nums sm:px-2.5 sm:text-sm">
              <Trophy className="h-3.5 w-3.5 text-brand dark:text-[#93bce8]" aria-hidden="true" />
              {totalScore}
            </div>
            {isEndless && (
              <Button
                size="sm"
                variant="signal"
                onClick={handleFinishEndless}
                disabled={finishing}
                className="min-h-11 px-2.5 text-xs sm:px-3.5"
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{finishing ? "Finishing..." : "Finish & Score"}</span>
                <span className="sm:hidden">{finishing ? "..." : "Finish"}</span>
              </Button>
            )}
          </div>
        </div>
        <div className="h-1 w-full bg-subtle">
          <div
            className="h-full bg-brand transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {isEndless ? (
        <main className="flex min-h-0 w-full flex-1 flex-col overflow-hidden">
          <EndlessScrollFeed
            slides={endlessSlides}
            activeTurnIndex={activeEndlessTurn}
            superpowerState={superpowerState}
            submitting={submitting}
            error={error}
            onActiveTurnChange={handleActiveEndlessTurnChange}
            onToggleOption={handleEndlessToggleOption}
            onShortAnswerChange={handleEndlessShortAnswerChange}
            onSubmit={handleEndlessSubmit}
            onActivateSuperpower={handleActivateSuperpower}
            scrollToTurnRef={scrollToTurnRef}
          />
        </main>
      ) : (
        <main className="relative mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2.5 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-3 sm:gap-3 sm:px-5 sm:py-4">
          {gameMode === "SAVE_THE_SHIP" && (
            <div
              className="pointer-events-none fixed inset-0 z-0 select-none overflow-hidden"
              aria-hidden="true"
            >
              <img
                src="/images/ship/bg.jpeg"
                alt=""
                className="h-full w-full object-cover object-center opacity-70"
              />
              <div className="absolute inset-0 bg-canvas/82 dark:bg-canvas/85" />
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="relative z-10 shrink-0 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-xs text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
            >
              {error}
            </div>
          )}

          {isSpecialMode ? (
            <div
              className={`relative z-10 my-auto grid w-full shrink-0 grid-cols-1 gap-2.5 pb-4 sm:gap-3 sm:pb-0 ${
                gameMode === "KNOWLEDGE_TYCOON" ||
                gameMode === "SAVE_THE_SHIP" ||
                gameMode === "ALCHEMIST"
                  ? "lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)] lg:items-start"
                  : "lg:grid-cols-[minmax(250px,310px)_minmax(0,1fr)] lg:items-center"
              }`}
            >
              <aside className="flex min-w-0 flex-col gap-2.5 sm:gap-3">
                <SinglePlayerModeHud
                  gameMode={gameMode}
                  modeState={modeState}
                  disabled={
                    gameMode === "KNOWLEDGE_TYCOON" || gameMode === "ALCHEMIST"
                      ? Boolean(feedback?.completed) || submitting
                      : Boolean(feedback)
                  }
                  compact
                  onTycoonAction={handleTycoonAction}
                  onAlchemistAction={handleAlchemistAction}
                />
                <div className="hidden lg:block">
                  <SuperpowerBar
                    state={superpowerState}
                    disabled={Boolean(feedback)}
                    compact
                    orientation="vertical"
                    onActivate={handleActivateSuperpower}
                  />
                </div>
                <div className="lg:hidden">
                  <SuperpowerBar
                    state={superpowerState}
                    disabled={Boolean(feedback)}
                    compact
                    orientation="horizontal"
                    onActivate={handleActivateSuperpower}
                  />
                </div>
              </aside>

              <section className="flex min-w-0 flex-col gap-2.5 sm:gap-3">
                <QuestionCard
                  question={question}
                  selectedIds={selectedIds}
                  onToggleOption={handleToggleOption}
                  shortAnswerValues={shortAnswerValues}
                  onShortAnswerChange={handleShortAnswerChange}
                  onSubmit={handleSubmit}
                  submitting={submitting}
                  locked={Boolean(feedback)}
                  revealCorrectIds={feedback?.correctOptionIds ?? null}
                  compact
                />
                {feedbackBanner}
              </section>
            </div>
          ) : (
            <div className="mx-auto my-auto flex w-full max-w-4xl shrink-0 flex-col gap-2.5 pb-4 sm:gap-3 sm:pb-0">
              <SuperpowerBar
                state={superpowerState}
                disabled={Boolean(feedback)}
                compact
                orientation="horizontal"
                onActivate={handleActivateSuperpower}
              />
              <QuestionCard
                question={question}
                selectedIds={selectedIds}
                onToggleOption={handleToggleOption}
                shortAnswerValues={shortAnswerValues}
                onShortAnswerChange={handleShortAnswerChange}
                onSubmit={handleSubmit}
                submitting={submitting}
                locked={Boolean(feedback)}
                revealCorrectIds={feedback?.correctOptionIds ?? null}
                compact
              />
              {feedbackBanner}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
