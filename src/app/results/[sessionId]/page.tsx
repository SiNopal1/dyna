"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Award, BookOpen, CheckCircle2, Flame, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { getOrCreateGuestToken } from "@/lib/guestToken";
import { calculateLevelProgress } from "@/lib/game-engine/progression";
import { Badge, Card } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";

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
          <p className="text-sm text-red-700">{error}</p>
        </Card>
      </div>
    );
  }

  if (!data) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-slate-600">Loading results...</div>;
  }

  const needsReview = data.answers.filter((a) => !a.isCorrect);
  const levelProgress = data.profile ? calculateLevelProgress(data.profile.totalXp) : null;
  const totalPages = Math.max(1, Math.ceil(data.answers.length / REVIEW_PAGE_SIZE));
  const pagedAnswers = data.answers.slice(
    (page - 1) * REVIEW_PAGE_SIZE,
    page * REVIEW_PAGE_SIZE,
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Badge tone="emerald">Session Complete</Badge>
            <h1 className="mt-2 text-2xl font-bold text-slate-950 sm:text-3xl">
              {data.bankTitle}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review your performance and revisit any missed concepts below.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.bankId && (
              <Link
                href={`/play/${data.bankId}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Play Again
              </Link>
            )}
            <Link
              href="/explore"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Explore More
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-500">Total Score</p>
            <p className="mt-1 font-mono text-xl font-bold text-slate-950">{data.totalScore}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-500">Accuracy</p>
            <p className="mt-1 font-mono text-xl font-bold text-emerald-700">
              {data.accuracyPercent}%
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-500">Correct / Missed</p>
            <p className="mt-1 font-mono text-xl font-bold text-slate-950">
              {data.correctCount}/{data.incorrectCount}
              {data.partialCount > 0 ? ` (+${data.partialCount}p)` : ""}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-500">Highest Streak</p>
            <p className="mt-1 flex items-center gap-1 font-mono text-xl font-bold text-amber-700">
              <Flame className="h-4 w-4" />
              {data.highestStreak}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="text-xs font-medium text-slate-500">Avg Response</p>
            <p className="mt-1 font-mono text-xl font-bold text-slate-950">
              {(data.avgResponseMs / 1000).toFixed(1)}s
            </p>
          </div>
        </div>

        {data.isGuest ? (
          <div className="mt-5 flex flex-col gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 text-sm text-blue-950">
              <Sparkles className="h-5 w-5 shrink-0 text-blue-700" />
              <span>
                You played as a <strong>Guest</strong>. Create an account to earn persistent XP,
                level up, and save gameplay history.
              </span>
            </div>
            <Link
              href="/register"
              className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Sign up free
            </Link>
          </div>
        ) : (
          levelProgress && (
            <div className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-emerald-950">
                  <Award className="h-5 w-5 text-emerald-700" />
                  <span>+{data.xpEarned} XP Earned</span>
                  <Badge tone="blue">Level {levelProgress.level}</Badge>
                </div>
                <span className="font-mono text-xs text-emerald-900">
                  {levelProgress.xpIntoCurrentLevel} / {levelProgress.xpRequiredForNextLevel} XP to
                  Lv.{levelProgress.level + 1}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-emerald-200">
                <div
                  className="h-full rounded-full bg-emerald-700"
                  style={{ width: `${levelProgress.progressPercent}%` }}
                />
              </div>
            </div>
          )
        )}
      </Card>

      {needsReview.length > 0 && (
        <Card className="border-amber-200">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-700" />
            <h2 className="text-lg font-bold text-slate-950">
              Questions That Need Further Review ({needsReview.length})
            </h2>
          </div>
          <div className="mt-4 space-y-3">
            {needsReview.map((item, idx) => (
              <div key={item.questionId || idx} className="rounded-lg border border-amber-200 bg-amber-50/40 p-4 text-sm">
                <p className="font-semibold text-slate-900">{item.prompt}</p>
                <p className="mt-1.5 text-xs text-emerald-800">
                  <strong>Correct answer:</strong>{" "}
                  {item.options
                    .filter((o) => item.correctOptionIds.includes(o.id))
                    .map((o) => o.text)
                    .join(", ")}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  <strong>Explanation:</strong> {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <h2 className="text-lg font-bold text-slate-950">Full Question Breakdown</h2>
        <div className="mt-4 space-y-3">
          {pagedAnswers.map((item, idx) => (
            <div key={item.questionId || idx} className="rounded-lg border border-slate-200 p-4 text-sm">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {item.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-red-700" />
                  )}
                  <span className="font-semibold text-slate-900">{item.prompt}</span>
                </div>
                <span className="shrink-0 font-mono text-xs font-semibold text-slate-700">
                  +{item.pointsAwarded} pts
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600">{item.explanation}</p>
            </div>
          ))}
        </div>
        <div className="mt-4">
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
