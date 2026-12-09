"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  Copy,
  FolderPlus,
  Globe,
  Link2,
  Lock,
  Play,
  Search,
  Sparkles,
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
  tags: Array<{ slug: string; displayName: string }>;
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
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 sm:text-3xl">
            {profile ? `Welcome back, ${profile.username}` : "My Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Organize question banks with custom keywords, import AI-generated packs, and track XP.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/ai-skill"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
            AI Skill
          </Link>
          <Link
            href="/banks/new"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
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
              <div className="flex items-center gap-2">
                <Badge tone="blue">Level {levelInfo.level}</Badge>
                <span className="font-mono text-sm font-semibold text-slate-900">
                  {levelInfo.totalXp} XP total
                </span>
              </div>
              <p className="mt-1.5 text-sm text-slate-600">
                {levelInfo.xpRemainingToNextLevel} XP needed to reach Level {levelInfo.level + 1}
              </p>
            </div>
            <div className="w-full sm:w-72">
              <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                <span>
                  {levelInfo.xpIntoCurrentLevel} / {levelInfo.xpRequiredForNextLevel} XP
                </span>
                <span>{levelInfo.progressPercent}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-blue-700 transition-all"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-xl font-bold text-slate-950">My Question Banks ({total})</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateUrl({ q: queryInput, page: 1 });
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Filter my banks..."
              aria-label="Filter my question banks"
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            Filter
          </button>
        </form>
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white p-6"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<FolderPlus className="h-5 w-5" />}
            title="No question banks yet"
            description="Create your first question bank and add questions manually or import them via Dyna's AI Skill JSON format."
            action={
              <Link
                href="/banks/new"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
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
                <Card key={bank.id} className="flex flex-col justify-between">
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
                      <span className="text-xs font-medium text-slate-500">
                        {bank.questionCount} questions
                      </span>
                    </div>

                    <Link
                      href={`/banks/${bank.id}`}
                      className="mt-3 block text-lg font-bold text-slate-900 hover:text-blue-700"
                    >
                      {bank.title}
                    </Link>
                    <p className="mt-1 text-sm text-slate-600 line-clamp-2">
                      {bank.description || "No description"}
                    </p>
                    {bank.tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {bank.tags.map((t) => (
                          <Badge key={t.slug} tone="slate">
                            #{t.displayName}
                          </Badge>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <Link
                      href={`/banks/${bank.id}`}
                      className="inline-flex min-h-10 flex-1 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      Manage
                    </Link>
                    <Link
                      href={`/banks/${bank.id}/import`}
                      className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      title="Import JSON questions"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    {bank.visibility !== "PRIVATE" && (
                      <button
                        type="button"
                        onClick={() => copyShareLink(bank)}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        title="Copy direct share link"
                      >
                        {copiedId === bank.id ? (
                          <Check className="h-4 w-4 text-emerald-700" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                    )}
                    {bank.questionCount > 0 && (
                      <Link
                        href={`/play/${bank.id}`}
                        className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white hover:bg-blue-800"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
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
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-600">Loading...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
