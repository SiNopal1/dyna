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
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <Card className="py-10 text-center text-sm text-ink-secondary">
          Loading profile and history...
        </Card>
      </div>
    );
  }

  const { profile, stats, history, totalHistory, pageSize } = data;
  const totalPages = Math.max(1, Math.ceil(totalHistory / pageSize));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      <Card className="shadow-sm">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <Badge tone="blue">Level {profile.level}</Badge>
              <span className="font-mono text-sm font-bold text-signal tabular-nums">
                {profile.totalXp} XP
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl font-bold text-ink">{profile.username}</h1>
            <p className="mt-1 text-sm text-ink-secondary">
              <strong className="font-mono text-ink">{profile.xpRemainingToNextLevel} XP</strong>{" "}
              until Level {profile.level + 1}
            </p>
          </div>
          <div className="w-full sm:w-72">
            <div className="mb-1.5 flex justify-between font-mono text-xs font-semibold text-ink-secondary tabular-nums">
              <span>
                {profile.xpIntoCurrentLevel} / {profile.xpRequiredForNextLevel} XP
              </span>
              <span className="text-brand dark:text-[#93bce8]">{profile.progressPercent}%</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-subtle">
              <div
                className="h-full rounded-full bg-brand"
                style={{ width: `${profile.progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-line bg-subtle/60 p-4">
            <p className="text-xs font-medium text-ink-muted">Sessions Played</p>
            <p className="mt-1.5 flex items-center gap-2 font-mono text-2xl font-bold text-ink tabular-nums">
              <History className="h-4 w-4 text-brand dark:text-[#93bce8]" />
              {stats.gamesPlayed}
            </p>
          </div>
          <div className="rounded-lg border border-line bg-subtle/60 p-4">
            <p className="text-xs font-medium text-ink-muted">Lifetime Score</p>
            <p className="mt-1.5 flex items-center gap-2 font-mono text-2xl font-bold text-ink tabular-nums">
              <Trophy className="h-4 w-4 text-signal" />
              {stats.totalScore}
            </p>
          </div>
          <div className="rounded-lg border border-[#bbf7d0] bg-[#ecfdf3] p-4 dark:border-[#166534] dark:bg-[#0f291c]">
            <p className="text-xs font-medium text-[#15803d] dark:text-[#4ade80]">
              Overall Accuracy
            </p>
            <p className="mt-1.5 flex items-center gap-2 font-mono text-2xl font-bold text-[#14532d] dark:text-[#bbf7d0] tabular-nums">
              <Award className="h-4 w-4" />
              {stats.accuracyPercent}%
            </p>
          </div>
          <div className="rounded-lg border border-signal/30 bg-signal-soft p-4">
            <p className="text-xs font-medium text-signal">Best Streak</p>
            <p className="mt-1.5 flex items-center gap-2 font-mono text-2xl font-bold text-signal tabular-nums">
              <Flame className="h-4 w-4" />
              {stats.bestStreak}
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-lg font-bold text-ink">
          Gameplay History <span className="font-mono text-sm text-ink-muted">({totalHistory})</span>
        </h2>
        {history.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No completed sessions yet"
              description="Play any public or personal question bank to start earning XP and tracking accuracy."
              action={
                <Link
                  href="/explore"
                  className="inline-flex min-h-11 items-center rounded-full bg-brand px-5 text-sm font-semibold text-brand-ink hover:bg-brand-hover"
                >
                  Browse Public Banks
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {history.map((s) => (
              <div
                key={s.id}
                className="flex flex-col gap-3 rounded-lg border border-line bg-subtle/40 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={s.mode === "PVP" ? "signal" : "blue"}>
                      {s.mode === "PVP" ? "PvP" : "Solo"}
                    </Badge>
                    <span className="font-semibold text-ink">
                      {s.bank_title_snapshot || "Quiz Session"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-ink-secondary tabular-nums">
                    {s.correct_count} correct · {s.incorrect_count} incorrect · Best streak{" "}
                    {s.highest_streak}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right font-mono text-xs tabular-nums">
                    <p className="font-bold text-ink">{s.total_score} pts</p>
                    <p className="font-semibold text-[#15803d] dark:text-[#4ade80]">
                      +{s.xp_earned} XP
                    </p>
                  </div>
                  {s.mode === "SINGLE_PLAYER" && (
                    <Link
                      href={`/results/${s.id}`}
                      className="inline-flex min-h-10 items-center rounded-lg border border-line-strong bg-surface px-3.5 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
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
    <Suspense
      fallback={<div className="p-10 text-center text-sm text-ink-secondary">Loading profile...</div>}
    >
      <ProfileContent />
    </Suspense>
  );
}
