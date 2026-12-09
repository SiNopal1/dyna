"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Flame, Info, XCircle } from "lucide-react";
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

  // Auto-submit when countdown hits 0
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

  // Keyboard shortcuts 1-8 and Enter
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!question || feedback) return;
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
  }, [question, feedback, selectedIds, handleSubmit]);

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

  function handleAdvance() {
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
  }

  if (loading) {
    return <div className="mx-auto max-w-3xl px-4 py-12 text-sm text-slate-600">Loading quiz...</div>;
  }

  if (!question) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Card>
          <p className="text-sm text-red-700">{error || "Question unavailable."}</p>
        </Card>
      </div>
    );
  }

  const progressPct = Math.round(((currentIndex + (feedback ? 1 : 0)) / totalQuestions) * 100);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {bankTitle}
          </p>
          <p className="text-sm font-bold text-slate-900">
            Question {currentIndex + 1} of {totalQuestions}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {secondsLeft !== null && (
            <div
              className={`rounded-lg border px-3 py-1.5 font-mono text-sm font-bold ${
                secondsLeft <= 5
                  ? "border-red-300 bg-red-50 text-red-800"
                  : "border-slate-200 bg-white text-slate-800"
              }`}
            >
              {secondsLeft}s
            </div>
          )}
          <div className="flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-bold text-amber-900">
            <Flame className="h-4 w-4 text-amber-600" aria-hidden="true" />
            {streak}
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm font-bold text-slate-900">
            {totalScore} pts
          </div>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-blue-700 transition-all"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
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
              ? "border-emerald-300 bg-emerald-50/70"
              : feedback.isPartial
                ? "border-amber-300 bg-amber-50/70"
                : "border-red-300 bg-red-50/70"
          }
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-2.5">
              {feedback.isCorrect ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              ) : feedback.isPartial ? (
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" />
              )}
              <div>
                <h3 className="text-base font-bold text-slate-950">
                  {feedback.isCorrect
                    ? "Correct!"
                    : feedback.isPartial
                      ? `Partially Correct (${Math.round(feedback.correctnessRatio * 100)}%)`
                      : "Incorrect"}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-800">
                  {feedback.explanation}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2 font-mono text-xs text-slate-700">
                  <span className="rounded bg-white/80 px-2 py-0.5">
                    +{feedback.pointsAwarded} pts
                  </span>
                  {feedback.speedBonus > 0 && (
                    <span className="rounded bg-white/80 px-2 py-0.5">
                      Speed +{feedback.speedBonus}
                    </span>
                  )}
                  <span className="rounded bg-white/80 px-2 py-0.5">
                    Streak ×{feedback.streakMultiplier.toFixed(1)}
                  </span>
                  {feedback.superpowerMultiplier > 1 && (
                    <span className="rounded bg-amber-200 px-2 py-0.5 font-bold text-amber-950">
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
