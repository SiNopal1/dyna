"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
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

interface BankDetail {
  id: string;
  title: string;
  description: string | null;
  visibility: "PRIVATE" | "PUBLIC" | "UNLISTED";
  shareCode: string;
  questionCount: number;
  tags: Array<{ slug: string; displayName: string }>;
}

interface QuestionRow {
  id: string;
  type: "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE";
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionIds: string[];
  explanation: string;
  difficulty: string | null;
  keywords: string[];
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
  const [keywordsText, setKeywordsText] = useState("");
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
    setKeywordsText((json.bank.tags || []).map((t: { displayName: string }) => t.displayName).join(", "));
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
    const keywords = keywordsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch(`/api/v1/banks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, visibility, keywords }),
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
    return <div className="mx-auto max-w-5xl px-4 py-10 text-sm text-slate-600">Loading bank...</div>;
  }

  if (error || !bank) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card>
          <p className="text-sm text-red-700">{error || "Question bank not found."}</p>
          <Link href="/dashboard" className="mt-4 inline-block text-sm font-semibold text-blue-700">
            ← Back to Dashboard
          </Link>
        </Card>
      </div>
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalQuestions / PAGE_SIZE));

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <Link href="/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">
        ← Back to Dashboard
      </Link>

      <Card className="mt-4">
        {editingMeta ? (
          <form onSubmit={handleSaveMeta} className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Edit Bank Details</h2>
            <div>
              <label className="block text-sm font-medium text-slate-800">Title</label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-800">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-slate-800">Visibility</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as "PRIVATE" | "PUBLIC" | "UNLISTED")}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="PRIVATE">Private (owner only)</option>
                  <option value="UNLISTED">Unlisted (direct link)</option>
                  <option value="PUBLIC">Public (discoverable)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-800">
                  Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={savingMeta}>
                {savingMeta ? "Saving..." : "Save changes"}
              </Button>
              <Button variant="outline" onClick={() => setEditingMeta(false)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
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
                {bank.tags.map((t) => (
                  <Badge key={t.slug} tone="slate">
                    #{t.displayName}
                  </Badge>
                ))}
              </div>
              <h1 className="mt-3 text-2xl font-bold text-slate-950">{bank.title}</h1>
              {bank.description && (
                <p className="mt-1 text-sm text-slate-600">{bank.description}</p>
              )}
              {bank.visibility !== "PRIVATE" && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  <span>Share link:</span>
                  <code className="rounded bg-slate-100 px-2 py-1 font-mono text-slate-800">
                    /b/{bank.shareCode}
                  </code>
                  <button
                    type="button"
                    onClick={copyShareLink}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-700" /> Copied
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
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-sm font-semibold text-white hover:bg-blue-800"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Play
                  </Link>
                  <Link
                    href={`/pvp?bankId=${bank.id}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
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
        <h2 className="text-xl font-bold text-slate-950">Questions ({totalQuestions})</h2>
        <div className="flex flex-wrap items-center gap-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              navigateFilters({ q: searchInput, page: 1 });
            }}
            className="flex gap-1.5"
          >
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search questions..."
                className="min-h-10 w-44 rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm sm:w-56"
              />
            </div>
            <button
              type="submit"
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Find
            </button>
          </form>

          <Link
            href={`/banks/${bank.id}/import`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Import JSON
          </Link>
          <Link
            href={`/banks/${bank.id}/questions/new`}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 text-sm font-semibold text-white hover:bg-blue-800"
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
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  href={`/banks/${bank.id}/questions/new`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white"
                >
                  <Plus className="h-4 w-4" />
                  Add Question
                </Link>
                <Link
                  href={`/banks/${bank.id}/import`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800"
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
                        <span className="font-mono text-xs font-semibold text-slate-500">
                          #{(pageParam - 1) * PAGE_SIZE + idx + 1}
                        </span>
                        <Badge tone="blue">{q.type.replace("_", " ")}</Badge>
                        {q.difficulty && <Badge tone="slate">{q.difficulty}</Badge>}
                        {q.keywords.map((kw) => (
                          <Badge key={kw} tone="slate">
                            #{kw}
                          </Badge>
                        ))}
                      </div>
                      <p className="mt-2 font-semibold text-slate-900">{q.prompt}</p>
                      <div className="mt-2.5 grid gap-1.5 sm:grid-cols-2">
                        {q.options.map((opt) => {
                          const isCorrect = q.correctOptionIds.includes(opt.id);
                          return (
                            <div
                              key={opt.id}
                              className={`rounded-md border px-2.5 py-1.5 text-xs ${
                                isCorrect
                                  ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-900"
                                  : "border-slate-200 bg-slate-50 text-slate-700"
                              }`}
                            >
                              <span className="font-mono uppercase">{opt.id}.</span> {opt.text}
                            </div>
                          );
                        })}
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                        <span className="font-semibold text-slate-800">Explanation:</span>{" "}
                        {q.explanation}
                      </p>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <Link
                        href={`/banks/${bank.id}/questions/${q.id}/edit`}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-800 hover:bg-red-100 cursor-pointer"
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
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-600">Loading...</div>}>
      <BankDetailContent />
    </Suspense>
  );
}
