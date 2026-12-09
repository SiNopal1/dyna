"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Search, Swords, Tag } from "lucide-react";
import { Card, Badge } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { EmptyState } from "@/components/ui/EmptyState";

interface PublicBankItem {
  id: string;
  title: string;
  description: string | null;
  shareCode: string;
  questionCount: number;
  authorLabel: string;
  tags: Array<{ slug: string; displayName: string }>;
  updatedAt: string;
}

const PAGE_SIZE = 9;

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qParam = searchParams.get("q") || "";
  const tagParam = searchParams.get("tag") || "";
  const pageParam = Math.max(1, Number(searchParams.get("page") || "1") || 1);

  const [queryInput, setQueryInput] = useState(qParam);
  const [items, setItems] = useState<PublicBankItem[]>([]);
  const [allTags, setAllTags] = useState<Array<{ slug: string; displayName: string }>>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setQueryInput(qParam);
  }, [qParam]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          scope: "public",
          page: String(pageParam),
          pageSize: String(PAGE_SIZE),
        });
        if (qParam) params.set("q", qParam);
        if (tagParam) params.set("tag", tagParam);

        const res = await fetch(`/api/v1/banks?${params.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load public question banks");
        if (active) {
          setItems(json.items || []);
          setTotal(json.total || 0);
          setAllTags(json.availableTags || []);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Failed to load banks");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [qParam, tagParam, pageParam]);

  function updateFilters(next: { q?: string; tag?: string; page?: number }) {
    const params = new URLSearchParams();
    const qVal = next.q !== undefined ? next.q : qParam;
    const tagVal = next.tag !== undefined ? next.tag : tagParam;
    const pVal = next.page !== undefined ? next.page : 1;
    if (qVal.trim()) params.set("q", qVal.trim());
    if (tagVal) params.set("tag", tagVal);
    if (pVal > 1) params.set("page", String(pVal));
    router.push(`/explore${params.toString() ? `?${params.toString()}` : ""}`);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 sm:text-3xl">Explore Public Quizzes</h1>
          <p className="mt-1 text-sm text-slate-600">
            Play immediately as a guest or signed-in student. Filter by topic keywords.
          </p>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateFilters({ q: queryInput, page: 1 });
          }}
          className="flex w-full gap-2 sm:w-auto"
        >
          <div className="relative flex-1 sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search title or topic..."
              aria-label="Search public question banks"
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
          <button
            type="submit"
            className="min-h-11 rounded-lg bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      {allTags.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            Keywords:
          </span>
          <button
            type="button"
            onClick={() => updateFilters({ tag: "", page: 1 })}
            className={`min-h-8 rounded-full border px-3 text-xs font-medium cursor-pointer ${
              !tagParam
                ? "border-blue-700 bg-blue-700 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            All
          </button>
          {allTags.map((t) => (
            <button
              key={t.slug}
              type="button"
              onClick={() => updateFilters({ tag: tagParam === t.slug ? "" : t.slug, page: 1 })}
              className={`min-h-8 rounded-full border px-3 text-xs font-medium cursor-pointer ${
                tagParam === t.slug
                  ? "border-blue-700 bg-blue-700 text-white"
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              #{t.displayName}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      <div className="mt-6">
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
            icon={<BookOpen className="h-5 w-5" />}
            title="No matching public question banks"
            description="Try clearing your search or keyword filter, or create your own question bank."
            action={
              (qParam || tagParam) && (
                <button
                  type="button"
                  onClick={() => updateFilters({ q: "", tag: "", page: 1 })}
                  className="min-h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Clear filters
                </button>
              )
            }
          />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {items.map((bank) => (
                <Card key={bank.id} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="blue">{bank.questionCount} questions</Badge>
                      <span className="text-xs text-slate-500">by {bank.authorLabel}</span>
                    </div>
                    <h2 className="mt-3 text-lg font-bold text-slate-900">{bank.title}</h2>
                    <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
                      {bank.description || "Academic practice question bank."}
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
                  <div className="mt-5 flex items-center gap-2">
                    <Link
                      href={`/play/${bank.id}`}
                      className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white hover:bg-blue-800"
                    >
                      Play solo
                    </Link>
                    <Link
                      href={`/pvp?bankId=${bank.id}`}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                      title="Challenge a friend in 2-player PvP"
                    >
                      <Swords className="h-4 w-4" aria-hidden="true" />
                      PvP
                    </Link>
                  </div>
                </Card>
              ))}
            </div>

            <Pagination
              page={pageParam}
              totalPages={totalPages}
              totalItems={total}
              pageSize={PAGE_SIZE}
              onPageChange={(nextPage) => updateFilters({ page: nextPage })}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-600">Loading...</div>}>
      <ExploreContent />
    </Suspense>
  );
}
