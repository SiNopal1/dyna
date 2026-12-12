"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Play, Search, Swords } from "lucide-react";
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
  updatedAt: string;
}

const PAGE_SIZE = 9;

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qParam = searchParams.get("q") || "";
  const pageParam = Math.max(1, Number(searchParams.get("page") || "1") || 1);

  const [queryInput, setQueryInput] = useState(qParam);
  const [items, setItems] = useState<PublicBankItem[]>([]);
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

        const res = await fetch(`/api/v1/banks?${params.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load public question banks");
        if (active) {
          setItems(json.items || []);
          setTotal(json.total || 0);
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
  }, [qParam, pageParam]);

  function updateFilters(next: { q?: string; page?: number }) {
    const params = new URLSearchParams();
    const qVal = next.q !== undefined ? next.q : qParam;
    const pVal = next.page !== undefined ? next.page : 1;
    if (qVal.trim()) params.set("q", qVal.trim());
    if (pVal > 1) params.set("page", String(pVal));
    router.push(`/explore${params.toString() ? `?${params.toString()}` : ""}`);
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      {/* Bold Full-Bleed Architectural Library Header */}
      <section className="relative w-full overflow-hidden border-b border-line bg-[#14171a]">
        <img
          src="/images/explore-library-banner.jpg"
          alt="Symmetrical university library aisle lined with warm wooden bookshelves and linen-bound academic books"
          width={1344}
          height={756}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0f1215]/80 via-[#0f1215]/70 to-[#0f1215]/88"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-[#f7f5f0] sm:text-4xl">
                Public Question Banks
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#e2ddd2]">
                Play immediately as a guest or signed-in student. Search by course title or topic.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateFilters({ q: queryInput, page: 1 });
              }}
              className="flex w-full gap-2 lg:w-auto"
            >
              <div className="relative flex-1 lg:w-80">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8b909a]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="Search title or topic..."
                  aria-label="Search public question banks"
                  className="min-h-11 w-full rounded border border-[#303236] bg-[#111315]/95 pl-10 pr-3 text-base sm:text-sm text-white placeholder:text-[#8b909a] focus:border-[#cae6dc] focus:outline-none focus:ring-2 focus:ring-[#285d49]/60"
                />
              </div>
              <button
                type="submit"
                className="min-h-11 rounded-full bg-[#cae6dc] px-5 text-sm font-semibold text-[#111111] transition-colors duration-150 hover:bg-[#b4dbd0]"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
          >
            {error}
          </div>
        )}

        {loading ? (
          <Card className="py-12 text-center text-sm text-ink-secondary">
            Loading public question banks...
          </Card>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="No matching public question banks"
            description="No public banks matched your current search. Clear your search to browse all available sets."
            action={
              qParam && (
                <button
                  type="button"
                  onClick={() => updateFilters({ q: "", page: 1 })}
                  className="min-h-11 rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-subtle"
                >
                  Clear search
                </button>
              )
            }
          />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {items.map((bank) => (
                <Card key={bank.id} interactive className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="blue">{bank.questionCount} questions</Badge>
                      <span className="truncate text-xs font-medium text-ink-muted">
                        by {bank.authorLabel}
                      </span>
                    </div>
                    <h2 className="mt-3.5 font-display text-lg font-bold text-ink leading-snug">
                      {bank.title}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary line-clamp-2">
                      {bank.description || "Academic practice question bank."}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center gap-2 border-t border-line pt-4">
                    <Link
                      href={`/play/${bank.id}`}
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink transition-colors duration-150 hover:bg-brand-hover"
                    >
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      Play solo
                    </Link>
                    <Link
                      href={`/pvp?bankId=${bank.id}`}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded border border-line-strong bg-surface px-3.5 text-sm font-semibold text-ink transition-colors duration-150 hover:border-[#285d49] hover:bg-signal-soft hover:text-[#cae6dc] light:hover:text-[#285d49]"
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
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-ink-secondary">Loading public banks...</div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
