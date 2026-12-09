"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Award, Flame, History, Trophy } from "lucide-react";
import { Badge, Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";

interface ProfilePayload {
  profile: {
    id: string;
    username: string;
    level: number;
    totalXp: number;
    xpIntoCurrentLevel: number;
    xpRequiredForNextLevel: number;
    xpRemainingToNextLevel: number;
    progressPercent: number;
  };
  stats: {
    gamesPlayed: number;
    totalScore: number;
    accuracyPercent: number;
    bestStreak: number;
  };
  history: Array<{
    id: string;
    bank_title_snapshot: string;
    mode: "SINGLE_PLAYER" | "PVP";
    total_score: number;
    correct_count: number;
    partial_count: number;
    incorrect_count: number;
    highest_streak: number;
    xp_earned: number;
    completed_at: string;
  }>;
  totalHistory: number;
  page: number;
  pageSize: number;
}

function ProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pageParam = Math.max(1, Number(searchParams.get("page") || "1") || 1);

  const [data, setData] = useState<ProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await fetch(`/api/v1/profile?page=${pageParam}&pageSize=10`);
      if (res.status === 401) {
        router.replace("/login?next=/profile");
        return;
      }
      if (res.ok) {
        setData(await res.json());
      }
      setLoading(false);
    }
    load();
  }, [pageParam, router]);

  if (loading || !data) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-sm text-slate-600">Loading profile...</div>;
  }

  const { profile, stats, history, totalHistory, pageSize } = data;
  const totalPages = Math.max(1, Math.ceil(totalHistory / pageSize));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Badge tone="blue">Level {profile.level}</Badge>
              <span className="font-mono text-sm font-semibold text-slate-700">
                {profile.totalXp} XP
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-950">{profile.username}</h1>
            <p className="mt-1 text-sm text-slate-600">
              {profile.xpRemainingToNextLevel} XP until Level {profile.level + 1}
            </p>
          </div>
          <div className="w-full sm:w-64">
            <div className="mb-1 flex justify-between text-xs font-medium text-slate-600">
              <span>
                {profile.xpIntoCurrentLevel} / {profile.xpRequiredForNextLevel} XP
              </span>
              <span>{profile.progressPercent}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-blue-700"
                style={{ width: `${profile.progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Sessions Played</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-slate-950">
              <History className="h-4 w-4 text-blue-700" />
              {stats.gamesPlayed}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Lifetime Score</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-slate-950">
              <Trophy className="h-4 w-4 text-amber-600" />
              {stats.totalScore}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Overall Accuracy</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-emerald-700">
              <Award className="h-4 w-4" />
              {stats.accuracyPercent}%
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-xs text-slate-500">Best Streak</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold text-amber-700">
              <Flame className="h-4 w-4" />
              {stats.bestStreak}
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-bold text-slate-950">Gameplay History ({totalHistory})</h2>
        {history.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No completed sessions yet"
              description="Play any public or personal question bank to start earning XP and tracking accuracy."
              action={
                <Link
                  href="/explore"
                  className="inline-flex min-h-10 items-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
                >
                  Explore Quizzes
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {history.map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-2 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={s.mode === "PVP" ? "amber" : "blue"}>{s.mode}</Badge>
                    <span className="font-semibold text-slate-900">
                      {s.bank_title_snapshot || "Quiz Session"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    {s.correct_count} correct · {s.incorrect_count} incorrect · Best streak{" "}
                    {s.highest_streak}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right font-mono text-xs">
                    <p className="font-bold text-slate-900">{s.total_score} pts</p>
                    <p className="text-emerald-700">+{s.xp_earned} XP</p>
                  </div>
                  {s.mode === "SINGLE_PLAYER" && (
                    <Link
                      href={`/results/${s.id}`}
                      className="inline-flex min-h-9 items-center rounded-lg border border-slate-300 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Review
                    </Link>
                  )}
                </div>
              </div>
            ))}

            <Pagination
              page={pageParam}
              totalPages={totalPages}
              totalItems={totalHistory}
              pageSize={pageSize}
              onPageChange={(next) => router.push(`/profile?page=${next}`)}
            />
          </div>
        )}
      </Card>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-600">Loading...</div>}>
      <ProfileContent />
    </Suspense>
  );
}
