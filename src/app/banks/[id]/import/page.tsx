"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, FileJson, Sparkles, Upload } from "lucide-react";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import type { ImportValidationResult } from "@/lib/game-engine/questionImportSchema";

const PREVIEW_PAGE_SIZE = 10;

export default function ImportJsonPage() {
  const { id: bankId } = useParams<{ id: string }>();
  const router = useRouter();

  const [rawJson, setRawJson] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [validation, setValidation] = useState<ImportValidationResult | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [previewPage, setPreviewPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelect(file: File | null) {
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    setRawJson(text);
    setValidation(null);
    setError(null);
  }

  async function handleValidatePreview() {
    setError(null);
    setValidation(null);
    setPreviewPage(1);
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/banks/${bankId}/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawJson, previewOnly: true, skipDuplicates }),
      });
      const json = await res.json();
      if (json.validation) {
        setValidation(json.validation);
      } else if (!res.ok) {
        setError(json.error || "Validation failed");
      }
    } catch {
      setError("Failed to validate JSON.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmImport() {
    setError(null);
    setImporting(true);
    try {
      const res = await fetch(`/api/v1/banks/${bankId}/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawJson, previewOnly: false, skipDuplicates }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.validation) setValidation(json.validation);
        setError(json.error || "Import failed");
        return;
      }
      router.push(`/banks/${bankId}`);
      router.refresh();
    } catch {
      setError("Network error while importing questions.");
    } finally {
      setImporting(false);
    }
  }

  const previewQuestions = validation?.questions || [];
  const totalPreviewPages = Math.max(1, Math.ceil(previewQuestions.length / PREVIEW_PAGE_SIZE));
  const pagedQuestions = previewQuestions.slice(
    (previewPage - 1) * PREVIEW_PAGE_SIZE,
    previewPage * PREVIEW_PAGE_SIZE,
  );

  const importableCount = skipDuplicates
    ? previewQuestions.filter((q) => !q.isDuplicateInBank && !q.isDuplicateInFile).length
    : previewQuestions.length;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/banks/${bankId}`}
          className="text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          ← Back to Question Bank
        </Link>
        <Link
          href="/ai-skill"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
        >
          <Sparkles className="h-4 w-4" />
          Need the AI Skill?
        </Link>
      </div>

      <Card className="mt-4">
        <h1 className="text-2xl font-bold text-slate-950">Import Questions from JSON</h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload or paste JSON generated with Dyna&apos;s AI Skill (Schema v1.0.0). We validate
          every field and show an interactive preview before saving.
        </p>

        <div className="mt-5">
          <label
            htmlFor="json-file"
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-6 py-8 text-center hover:border-blue-500 hover:bg-blue-50/40"
          >
            <Upload className="h-6 w-6 text-slate-500" aria-hidden="true" />
            <span className="mt-2 text-sm font-semibold text-slate-900">
              {fileName ? `Selected: ${fileName}` : "Choose a .json file to upload"}
            </span>
            <span className="mt-1 text-xs text-slate-500">Max 2 MB · Up to 200 questions</span>
            <input
              id="json-file"
              type="file"
              accept=".json,application/json"
              onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
              className="sr-only"
            />
          </label>
        </div>

        <div className="mt-4">
          <label htmlFor="raw-json" className="block text-sm font-medium text-slate-800">
            Or paste JSON directly
          </label>
          <textarea
            id="raw-json"
            rows={8}
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value);
              setValidation(null);
            }}
            placeholder='{"schemaVersion": "1.0.0", "questions": [...]}'
            className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
              className="h-4 w-4 accent-blue-700"
            />
            Skip duplicate questions (already in bank or repeated in file)
          </label>

          <Button onClick={handleValidatePreview} disabled={loading || !rawJson.trim()}>
            <FileJson className="h-4 w-4" aria-hidden="true" />
            {loading ? "Validating..." : "Validate & Preview"}
          </Button>
        </div>
      </Card>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {validation && !validation.valid && (
        <Card className="mt-6 border-red-200 bg-red-50/50">
          <div className="flex items-center gap-2 text-red-800">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-base font-bold">
              Validation Failed ({validation.errors.length} issue
              {validation.errors.length === 1 ? "" : "s"})
            </h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm">
            {validation.errors.map((err, i) => (
              <li key={i} className="rounded-md border border-red-200 bg-white px-3 py-2">
                <code className="font-mono text-xs font-semibold text-red-700">{err.path}</code>
                <p className="mt-0.5 text-slate-800">{err.message}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {validation && validation.valid && (
        <Card className="mt-6">
          <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                <h2 className="text-lg font-bold">
                  Import Preview ({previewQuestions.length} valid questions)
                </h2>
              </div>
              {validation.duplicateCount > 0 && (
                <p className="mt-1 text-xs text-amber-800">
                  {validation.duplicateCount} duplicate(s) detected.{" "}
                  {skipDuplicates
                    ? `${importableCount} new question(s) will be added.`
                    : "All questions will be imported."}
                </p>
              )}
            </div>

            <Button
              onClick={handleConfirmImport}
              disabled={importing || importableCount === 0}
            >
              {importing
                ? "Importing..."
                : `Confirm Import (${importableCount} question${importableCount === 1 ? "" : "s"})`}
            </Button>
          </div>

          <div className="mt-4 space-y-3">
            {pagedQuestions.map((q) => (
              <div
                key={q.index}
                className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    #{q.index + 1}
                  </span>
                  <Badge tone="blue">{q.type.replace("_", " ")}</Badge>
                  {q.difficulty && <Badge tone="slate">{q.difficulty}</Badge>}
                  {(q.isDuplicateInBank || q.isDuplicateInFile) && (
                    <Badge tone="amber">
                      {q.isDuplicateInBank ? "Duplicate in bank" : "Duplicate in file"}
                    </Badge>
                  )}
                </div>
                <p className="mt-2 font-semibold text-slate-900">{q.prompt}</p>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {q.options.map((opt) => (
                    <div
                      key={opt.id}
                      className={`rounded border px-2.5 py-1 text-xs ${
                        q.correctOptionIds.includes(opt.id)
                          ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-900"
                          : "border-slate-200 bg-white text-slate-700"
                      }`}
                    >
                      <span className="font-mono uppercase">{opt.id}.</span> {opt.text}
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  <strong className="text-slate-800">Explanation:</strong> {q.explanation}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4">
            <Pagination
              page={previewPage}
              totalPages={totalPreviewPages}
              totalItems={previewQuestions.length}
              pageSize={PREVIEW_PAGE_SIZE}
              onPageChange={setPreviewPage}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
