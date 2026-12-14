"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Edit3,
  Play,
  Plus,
  Search,
  Swords,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/ui/Pagination";
import { LatexText } from "@/components/ui/LatexText";
import { parseBlankKeyValue } from "@/lib/game-engine/scoring";

interface BankDetail {
  id: string;
  title: string;
  description: string | null;
  visibility: "PRIVATE" | "PUBLIC" | "UNLISTED";
  shareCode: string;
  questionCount: number;
}

interface QuestionRow {
  id: string;
  type: "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE" | "SHORT_ANSWER";
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionIds: string[];
  explanation: string;
  difficulty: string | null;
}

const PAGE_SIZE = 10;

function BankDetailContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const pageParam = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const qParam = searchParams.get("q") || "";

  const [bank, setBank] = useState<BankDetail | null>(null);
  const [questions, setQuestions] = useState<QuestionRow[]>([]);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingMeta, setEditingMeta] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"PRIVATE" | "PUBLIC" | "UNLISTED">("PRIVATE");
  const [savingMeta, setSavingMeta] = useState(false);

  const [searchInput, setSearchInput] = useState(qParam);
  const [copied, setCopied] = useState(false);

  async function loadBank() {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({
      page: String(pageParam),
      pageSize: String(PAGE_SIZE),
    });
    if (qParam) params.set("q", qParam);

    const res = await fetch(`/api/v1/banks/${id}?${params.toString()}`);
    const json = await res.json();
    if (!res.ok) {
      if (res.status === 401) {
        router.replace(`/login?next=/banks/${id}`);
        return;
      }
      setError(json.error || "Failed to load question bank");
      setLoading(false);
      return;
    }

    setBank(json.bank);
    setQuestions(json.questions || []);
    setTotalQuestions(json.totalQuestions || 0);
    setTitle(json.bank.title);
    setDescription(json.bank.description || "");
    setVisibility(json.bank.visibility);
    setLoading(false);
  }

  useEffect(() => {
    setSearchInput(qParam);
    loadBank();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, pageParam, qParam]);

  async function handleSaveMeta(e: React.FormEvent) {
    e.preventDefault();
    setSavingMeta(true);
    const res = await fetch(`/api/v1/banks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, visibility }),
    });
    setSavingMeta(false);
    if (res.ok) {
      setEditingMeta(false);
      loadBank();
    } else {
      const json = await res.json();
      setError(json.error || "Failed to update bank");
    }
  }

  async function handleDeleteBank() {
    if (!window.confirm("Delete this question bank and all its questions permanently?")) return;
    const res = await fetch(`/api/v1/banks/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/dashboard");
    }
  }

  async function handleDeleteQuestion(qid: string) {
    if (!window.confirm("Delete this question?")) return;
    const res = await fetch(`/api/v1/banks/${id}/questions/${qid}`, { method: "DELETE" });
    if (res.ok) {
      loadBank();
    }
  }

  function copyShareLink() {
    if (!bank) return;
    navigator.clipboard.writeText(`${window.location.origin}/b/${bank.shareCode}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function navigateFilters(next: { page?: number; q?: string }) {
    const params = new URLSearchParams();
    const qVal = next.q !== undefined ? next.q : qParam;
    const pVal = next.page !== undefined ? next.page : 1;
    if (qVal.trim()) params.set("q", qVal.trim());
    if (pVal > 1) params.set("page", String(pVal));
    router.push(`/banks/${id}${params.toString() ? `?${params.toString()}` : ""}`);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <Card className="py-10 text-center text-sm text-ink-secondary">
          Loading question bank...
        </Card>
      </div>
    );
  }

  if (error || !bank) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card>
          <p className="text-sm text-[#b91c1c] dark:text-[#fca5a5]">
            {error || "Question bank not found."}
          </p>
          <Link
            href="/dashboard"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand dark:text-[#93bce8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Dashboard
          </Link>
        </Card>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalQuestions / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Dashboard
      </Link>

      <Card className="mt-4">
        {editingMeta ? (
          <form onSubmit={handleSaveMeta} className="space-y-4">
            <h2 className="font-display text-lg font-bold text-ink">Edit Bank Details</h2>
            <div>
              <label htmlFor="edit-bank-title" className="block text-sm font-semibold text-ink">
                Title
              </label>
              <input
                id="edit-bank-title"
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="dyna-input mt-1.5 min-h-11 px-3.5"
              />
            </div>
            <div>
              <label htmlFor="edit-bank-desc" className="block text-sm font-semibold text-ink">
                Description
              </label>
              <textarea
                id="edit-bank-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="dyna-input mt-1.5 px-3.5 py-2"
              />
            </div>
            <div>
              <label htmlFor="edit-bank-vis" className="block text-sm font-semibold text-ink">
                Visibility
              </label>
              <select
                id="edit-bank-vis"
                value={visibility}
                onChange={(e) =>
                  setVisibility(e.target.value as "PRIVATE" | "PUBLIC" | "UNLISTED")
                }
                className="dyna-input mt-1.5 min-h-11 px-3"
              >
                <option value="PRIVATE">Private (owner only)</option>
                <option value="UNLISTED">Unlisted (direct link)</option>
                <option value="PUBLIC">Public (discoverable)</option>
              </select>
            </div>
            <div className="flex gap-2.5 pt-2">
              <Button type="submit" disabled={savingMeta}>
                {savingMeta ? "Saving..." : "Save changes"}
              </Button>
              <Button variant="outline" onClick={() => setEditingMeta(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  tone={
                    bank.visibility === "PUBLIC"
                      ? "emerald"
                      : bank.visibility === "UNLISTED"
                        ? "amber"
                        : "slate"
                  }
                >
                  {bank.visibility}
                </Badge>
                <Badge tone="blue">{bank.questionCount} questions</Badge>
              </div>
              <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
                {bank.title}
              </h1>
              {bank.description && (
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
                  {bank.description}
                </p>
              )}
              {bank.visibility !== "PRIVATE" && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                  <span>Share link:</span>
                  <code className="rounded-md border border-line bg-subtle px-2.5 py-1 font-mono text-ink">
                    /b/{bank.shareCode}
                  </code>
                  <button
                    type="button"
                    onClick={copyShareLink}
                    className="inline-flex min-h-9 items-center gap-1 rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#15803d] dark:text-[#4ade80]" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy URL
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {bank.questionCount > 0 && (
                <>
                  <Link
                    href={`/play/${bank.id}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    Play
                  </Link>
                  <Link
                    href={`/pvp?bankId=${bank.id}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:border-signal hover:bg-signal-soft hover:text-signal"
                  >
                    <Swords className="h-4 w-4" aria-hidden="true" />
                    PvP
                  </Link>
                </>
              )}
              <Button variant="outline" size="sm" onClick={() => setEditingMeta(true)}>
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                Edit bank
              </Button>
              <Button variant="danger" size="sm" onClick={handleDeleteBank}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete
              </Button>
            </div>
          </div>
        )}
      </Card>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="font-display text-xl font-bold text-ink">
          Questions <span className="font-mono text-base text-ink-muted">({totalQuestions})</span>
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateFilters({ q: searchInput, page: 1 });
            }}
            className="flex gap-1.5"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search questions..."
                aria-label="Search questions in this bank"
                className="dyna-input min-h-11 w-44 pl-9 pr-3 sm:w-56"
              />
            </div>
            <button
              type="submit"
              className="min-h-11 rounded-lg border border-line-strong bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
            >
              Find
            </button>
          </form>

          <Link
            href={`/banks/${bank.id}/import`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import JSON
          </Link>
          <Link
            href={`/banks/${bank.id}/questions/new`}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Question
          </Link>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {questions.length === 0 ? (
          <EmptyState
            title="No questions in this bank yet"
            description="Add a question manually or import a validated JSON file generated with Dyna's AI Skill."
            action={
              <div className="flex flex-wrap justify-center gap-2.5">
                <Link
                  href={`/banks/${bank.id}/questions/new`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-brand-ink hover:bg-brand-hover"
                >
                  <Plus className="h-4 w-4" />
                  Add Question
                </Link>
                <Link
                  href={`/banks/${bank.id}/import`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-subtle"
                >
                  <Upload className="h-4 w-4" />
                  Import JSON
                </Link>
              </div>
            }
          />
        ) : (
          <>
            <div className="space-y-3">
              {questions.map((q, idx) => (
                <Card key={q.id}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-ink-muted">
                          #{(pageParam - 1) * PAGE_SIZE + idx + 1}
                        </span>
                        <Badge tone="blue">{q.type.replace("_", " ")}</Badge>
                        {q.difficulty && <Badge tone="slate">{q.difficulty}</Badge>}
                      </div>
                      <p className="mt-2.5 font-semibold text-ink leading-snug">
                        <LatexText text={q.prompt} />
                      </p>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {q.type === "SHORT_ANSWER"
                          ? q.options.map((opt, bIdx) => {
                              const targetEntry = q.correctOptionIds
                                .map(parseBlankKeyValue)
                                .find((p) => p?.id === opt.id);
                              return (
                                <div
                                  key={opt.id}
                                  className="rounded-lg border border-[#bbf7d0] bg-[#ecfdf3] px-3 py-2 text-xs font-semibold text-[#14532d] dark:border-[#166534] dark:bg-[#0f291c] dark:text-[#bbf7d0]"
                                >
                                  <span className="font-mono font-bold">#{bIdx + 1}</span>{" "}
                                  <LatexText text={opt.text} inline /> ={" "}
                                  <span className="font-mono">{targetEntry?.rawValue ?? "?"}</span>
                                </div>
                              );
                            })
                          : q.options.map((opt) => {
                              const isCorrect = q.correctOptionIds.includes(opt.id);
                              return (
                                <div
                                  key={opt.id}
                                  className={`rounded-lg border px-3 py-2 text-xs ${
                                    isCorrect
                                      ? "border-[#bbf7d0] bg-[#ecfdf3] font-semibold text-[#14532d] dark:border-[#166534] dark:bg-[#0f291c] dark:text-[#bbf7d0]"
                                      : "border-line bg-subtle/50 text-ink-secondary"
                                  }`}
                                >
                                  <span className="font-mono font-bold uppercase">{opt.id}.</span>{" "}
                                  <LatexText text={opt.text} inline />
                                </div>
                              );
                            })}
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
                        <span className="font-semibold text-ink">Explanation:</span>{" "}
                        <LatexText text={q.explanation} />
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <Link
                        href={`/banks/${bank.id}/questions/${q.id}/edit`}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-subtle"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 text-xs font-semibold text-[#b91c1c] transition-colors hover:bg-[#fee2e2] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>

            <Pagination
              page={pageParam}
              totalPages={totalPages}
              totalItems={totalQuestions}
              pageSize={PAGE_SIZE}
              onPageChange={(p) => navigateFilters({ page: p })}
            />
          </>
        )}
      </div>
    </div>
  );
}

export default function BankDetailPage() {
  return (
    <Suspense
      fallback={<div className="p-10 text-center text-sm text-ink-secondary">Loading bank...</div>}
    >
      <BankDetailContent />
    </Suspense>
  );
}
