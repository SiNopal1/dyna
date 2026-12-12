"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Copy,
  FileCode2,
  FolderPlus,
  Globe,
  Link2,
  Lock,
  Play,
  Search,
  Upload,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { calculateLevelProgress } from "@/lib/game-engine/progression";
import { Badge, Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";

interface BankItem {
  id: string;
  title: string;
  description: string | null;
  visibility: "PRIVATE" | "PUBLIC" | "UNLISTED";
  shareCode: string;
  questionCount: number;
  updatedAt: string;
}

const PAGE_SIZE = 9;

function DashboardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qParam = searchParams.get("q") || "";
  const pageParam = Math.max(1, Number(searchParams.get("page") || "1") || 1);

  const [queryInput, setQueryInput] = useState(qParam);
  const [profile, setProfile] = useState<{ username: string; total_xp: number; level: number } | null>(
    null,
  );
  const [items, setItems] = useState<BankItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setQueryInput(qParam);
  }, [qParam]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/login?next=/dashboard");
        return;
      }

      const { data: prof } = await supabase
        .from("profiles")
        .select("username, total_xp, level")
        .eq("id", user.id)
        .single();
      if (active && prof) setProfile(prof);

      const params = new URLSearchParams({
        scope: "mine",
        page: String(pageParam),
        pageSize: String(PAGE_SIZE),
      });
      if (qParam) params.set("q", qParam);

      const res = await fetch(`/api/v1/banks?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        if (active) {
          setItems(json.items || []);
          setTotal(json.total || 0);
        }
      }
      if (active) setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [qParam, pageParam, router]);

  function updateUrl(next: { q?: string; page?: number }) {
    const params = new URLSearchParams();
    const qVal = next.q !== undefined ? next.q : qParam;
    const pVal = next.page !== undefined ? next.page : 1;
    if (qVal.trim()) params.set("q", qVal.trim());
    if (pVal > 1) params.set("page", String(pVal));
    router.push(`/dashboard${params.toString() ? `?${params.toString()}` : ""}`);
  }

  function copyShareLink(bank: BankItem) {
    const url = `${window.location.origin}/b/${bank.shareCode}`;
    navigator.clipboard.writeText(url);
    setCopiedId(bank.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const levelInfo = calculateLevelProgress(profile?.total_xp ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {profile ? `Welcome back, ${profile.username}` : "My Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage your question banks, import AI-generated packs, and track XP.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/ai-skill"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
          >
            <FileCode2 className="h-4 w-4 text-brand dark:text-[#93bce8]" aria-hidden="true" />
            AI Skill
          </Link>
          <Link
            href="/banks/new"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
          >
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            New Question Bank
          </Link>
        </div>
      </div>

      {profile && (
        <Card className="mt-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <Badge tone="blue">Level {levelInfo.level}</Badge>
                <span className="font-mono text-sm font-bold text-ink tabular-nums">
                  {levelInfo.totalXp} XP total
                </span>
              </div>
              <p className="mt-1.5 text-sm text-ink-secondary">
                <strong className="font-mono text-ink">{levelInfo.xpRemainingToNextLevel} XP</strong>{" "}
                needed to reach Level {levelInfo.level + 1}
              </p>
            </div>
            <div className="w-full sm:w-80">
              <div className="mb-1.5 flex justify-between font-mono text-xs font-semibold text-ink-secondary tabular-nums">
                <span>
                  {levelInfo.xpIntoCurrentLevel} / {levelInfo.xpRequiredForNextLevel} XP
                </span>
                <span className="text-brand dark:text-[#93bce8]">
                  {levelInfo.progressPercent}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-subtle">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-300"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-xl font-bold text-ink">
          My Question Banks <span className="font-mono text-base text-ink-muted">({total})</span>
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateUrl({ q: queryInput, page: 1 });
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Filter my banks..."
              aria-label="Filter my question banks"
              className="dyna-input min-h-11 pl-9 pr-3"
            />
          </div>
          <button
            type="submit"
            className="min-h-11 rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
          >
            Filter
          </button>
        </form>
      </div>

      <div className="mt-5">
        {loading ? (
          <Card className="py-12 text-center text-sm text-ink-secondary">
            Loading your question banks...
          </Card>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<FolderPlus className="h-5 w-5" />}
            title="No question banks yet"
            description="Create your first question bank to add questions manually or import them via Dyna's AI Skill JSON format."
            action={
              <Link
                href="/banks/new"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-brand-ink hover:bg-brand-hover"
              >
                <FolderPlus className="h-4 w-4" aria-hidden="true" />
                Create Question Bank
              </Link>
            }
          />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {items.map((bank) => (
                <Card key={bank.id} interactive className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        tone={
                          bank.visibility === "PUBLIC"
                            ? "emerald"
                            : bank.visibility === "UNLISTED"
                              ? "amber"
                              : "slate"
                        }
                      >
                        {bank.visibility === "PUBLIC" && <Globe className="h-3 w-3" />}
                        {bank.visibility === "UNLISTED" && <Link2 className="h-3 w-3" />}
                        {bank.visibility === "PRIVATE" && <Lock className="h-3 w-3" />}
                        {bank.visibility}
                      </Badge>
                      <span className="font-mono text-xs font-semibold text-ink-muted">
                        {bank.questionCount} questions
                      </span>
                    </div>

                    <Link
                      href={`/banks/${bank.id}`}
                      className="mt-3.5 block font-display text-lg font-bold text-ink transition-colors hover:text-brand dark:hover:text-[#93bce8]"
                    >
                      {bank.title}
                    </Link>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary line-clamp-2">
                      {bank.description || "No description"}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                    <Link
                      href={`/banks/${bank.id}`}
                      className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
                    >
                      Manage
                    </Link>
                    <Link
                      href={`/banks/${bank.id}/import`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                      title="Import JSON questions"
                      aria-label="Import JSON questions"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    {bank.visibility !== "PRIVATE" && (
                      <button
                        type="button"
                        onClick={() => copyShareLink(bank)}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
                        title="Copy direct share link"
                        aria-label="Copy direct share link"
                      >
                        {copiedId === bank.id ? (
                          <Check className="h-4 w-4 text-[#15803d] dark:text-[#4ade80]" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    )}
                    {bank.questionCount > 0 && (
                      <Link
                        href={`/play/${bank.id}`}
                        className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                        Play
                      </Link>
                    )}
                  </div>
                </Card>
              ))}
            </div>

            <Pagination
              page={pageParam}
              totalPages={totalPages}
              totalItems={total}
              pageSize={PAGE_SIZE}
              onPageChange={(p) => updateUrl({ page: p })}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={<div className="p-10 text-center text-sm text-ink-secondary">Loading dashboard...</div>}
    >
      <DashboardContent />
    </Suspense>
  );
}
