"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Flame, Info, Timer, Trophy, XCircle } from "lucide-react";
import { getOrCreateGuestToken } from "@/lib/guestToken";
import type { SuperpowerKey, SuperpowerState } from "@/lib/game-engine/gameConfig";
import { createInitialSuperpowerState } from "@/lib/game-engine/superpowers";
import { QuestionCard, type SanitizedQuestion } from "@/components/gameplay/QuestionCard";
import { SuperpowerBar } from "@/components/gameplay/SuperpowerBar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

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

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<FeedbackPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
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

  useEffect(() => {
    if (timeLimitSec <= 0 || feedback || loading || !question) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev === null) return null;
        return Math.max(0, prev - 1);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timeLimitSec, feedback, loading, question]);

  const handleSubmit = useCallback(async () => {
    if (!question || submitting || feedback) return;
    setSubmitting(true);
    setError(null);
    try {
      const guestToken = getOrCreateGuestToken();
      const res = await fetch(`/api/v1/sessions/${sessionId}/answer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          selectedOptionIds: selectedIds,
          guestToken,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to submit answer");
        return;
      }
      setFeedback(json);
      setTotalScore(json.totalScore);
      setStreak(json.streakAfter);
      setSuperpowerState(json.superpowerState);
    } catch {
      setError("Network error while submitting answer.");
    } finally {
      setSubmitting(false);
    }
  }, [question, submitting, feedback, sessionId, selectedIds]);

  const handleAdvance = useCallback(() => {
    if (!feedback) return;
    if (feedback.completed || !feedback.nextQuestion) {
      router.push(`/results/${sessionId}`);
      return;
    }
    setQuestion(feedback.nextQuestion);
    setCurrentIndex((i) => i + 1);
    setSelectedIds([]);
    setFeedback(null);
    setSecondsLeft(timeLimitSec > 0 ? timeLimitSec : null);
  }, [feedback, router, sessionId, timeLimitSec]);

  useEffect(() => {
    if (secondsLeft === 0 && !feedback && !submitting && question) {
      handleSubmit();
    }
  }, [secondsLeft, feedback, submitting, question, handleSubmit]);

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

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!question) return;
      if (feedback) {
        if (e.key === "Enter") {
          e.preventDefault();
          handleAdvance();
        }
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
  }, [question, feedback, selectedIds, handleSubmit, handleAdvance]);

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

  const progressPct = Math.round(((currentIndex + (feedback ? 1 : 0)) / totalQuestions) * 100);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 space-y-4">
      <div className="rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-ink-muted">{bankTitle}</p>
            <p className="font-display text-base font-bold text-ink">
              Question{" "}
              <span className="font-mono text-brand dark:text-[#93bce8]">{currentIndex + 1}</span>{" "}
              <span className="font-sans text-sm font-normal text-ink-muted">
                of {totalQuestions}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {secondsLeft !== null && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
                  secondsLeft <= 5
                    ? "border-[#b91c1c] bg-[#fef2f2] text-[#b91c1c] dark:border-[#991b1b] dark:bg-[#2d1215] dark:text-[#fca5a5]"
                    : "border-line bg-subtle text-ink"
                }`}
              >
                <Timer className="h-3.5 w-3.5" aria-hidden="true" />
                {secondsLeft}s
              </div>
            )}
            <div className="inline-flex items-center gap-1 rounded-lg border border-signal/30 bg-signal-soft px-3 py-1.5 font-mono text-sm font-bold text-signal tabular-nums">
              <Flame className="h-4 w-4" aria-hidden="true" />
              {streak}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-subtle px-3 py-1.5 font-mono text-sm font-bold text-ink tabular-nums">
              <Trophy className="h-3.5 w-3.5 text-brand dark:text-[#93bce8]" aria-hidden="true" />
              {totalScore}
            </div>
          </div>
        </div>

        <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-subtle">
          <div
            className="h-full rounded-full bg-brand transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
        >
          {error}
        </div>
      )}

      <SuperpowerBar
        state={superpowerState}
        disabled={Boolean(feedback)}
        onActivate={handleActivateSuperpower}
      />

      <QuestionCard
        question={question}
        selectedIds={selectedIds}
        onToggleOption={handleToggleOption}
        onSubmit={handleSubmit}
        submitting={submitting}
        locked={Boolean(feedback)}
        revealCorrectIds={feedback?.correctOptionIds ?? null}
      />

      {feedback && (
        <Card
          className={
            feedback.isCorrect
              ? "border-[#15803d] bg-[#ecfdf3] dark:border-[#166534] dark:bg-[#0f291c]"
              : feedback.isPartial
                ? "border-[#d97706] bg-[#fffbeb] dark:border-[#78350f] dark:bg-[#2b200c]"
                : "border-[#b91c1c] bg-[#fef2f2] dark:border-[#7f1d1d] dark:bg-[#2d1215]"
          }
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              {feedback.isCorrect ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#15803d] dark:text-[#4ade80]" />
              ) : feedback.isPartial ? (
                <Info className="mt-0.5 h-6 w-6 shrink-0 text-[#b45309] dark:text-[#fbbf24]" />
              ) : (
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#b91c1c] dark:text-[#fca5a5]" />
              )}
              <div>
                <h3 className="font-display text-lg font-bold text-ink">
                  {feedback.isCorrect
                    ? "Correct!"
                    : feedback.isPartial
                      ? `Partially Correct (${Math.round(feedback.correctnessRatio * 100)}%)`
                      : "Incorrect"}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                  {feedback.explanation}
                </p>
                <div className="mt-3 flex flex-wrap gap-2 font-mono text-xs font-semibold">
                  <span className="rounded-md border border-line bg-surface px-2.5 py-1 text-ink tabular-nums">
                    +{feedback.pointsAwarded} pts
                  </span>
                  {feedback.speedBonus > 0 && (
                    <span className="rounded-md border border-line bg-surface px-2.5 py-1 text-[#15803d] dark:text-[#4ade80] tabular-nums">
                      Speed +{feedback.speedBonus}
                    </span>
                  )}
                  <span className="rounded-md border border-line bg-surface px-2.5 py-1 text-ink-secondary tabular-nums">
                    Streak ×{feedback.streakMultiplier.toFixed(1)}
                  </span>
                  {feedback.superpowerMultiplier > 1 && (
                    <span className="rounded-md border border-signal/40 bg-signal-soft px-2.5 py-1 font-bold text-signal tabular-nums">
                      Power ×{feedback.superpowerMultiplier}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <Button onClick={handleAdvance} size="lg" className="shrink-0">
              {feedback.completed ? "View Results" : "Next Question"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
