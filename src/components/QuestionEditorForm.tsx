"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export interface QuestionFormInitialData {
  id?: string;
  type: "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE";
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionIds: string[];
  explanation: string;
  difficulty: "EASY" | "MEDIUM" | "HARD" | "";
  keywords: string[];
}

const DEFAULT_MC_OPTIONS = [
  { id: "a", text: "" },
  { id: "b", text: "" },
  { id: "c", text: "" },
  { id: "d", text: "" },
];

const TRUE_FALSE_OPTIONS = [
  { id: "true", text: "True" },
  { id: "false", text: "False" },
];

export function QuestionEditorForm({
  bankId,
  initial,
}: {
  bankId: string;
  initial?: QuestionFormInitialData;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);

  const [type, setType] = useState<"MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE">(
    initial?.type ?? "MULTIPLE_CHOICE",
  );
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [options, setOptions] = useState<Array<{ id: string; text: string }>>(
    initial?.options ?? DEFAULT_MC_OPTIONS,
  );
  const [correctIds, setCorrectIds] = useState<string[]>(initial?.correctOptionIds ?? ["a"]);
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD" | "">(
    initial?.difficulty ?? "",
  );
  const [keywordsText, setKeywordsText] = useState((initial?.keywords ?? []).join(", "));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleTypeChange(nextType: "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE") {
    setType(nextType);
    if (nextType === "TRUE_FALSE") {
      setOptions(TRUE_FALSE_OPTIONS);
      setCorrectIds(["true"]);
    } else if (type === "TRUE_FALSE") {
      setOptions(DEFAULT_MC_OPTIONS);
      setCorrectIds(["a"]);
    } else if (nextType === "MULTIPLE_CHOICE" && correctIds.length > 1) {
      setCorrectIds([correctIds[0]]);
    }
  }

  function toggleCorrect(optId: string) {
    if (type === "MULTIPLE_CHOICE" || type === "TRUE_FALSE") {
      setCorrectIds([optId]);
      return;
    }
    setCorrectIds((prev) =>
      prev.includes(optId) ? prev.filter((id) => id !== optId) : [...prev, optId],
    );
  }

  function addOption() {
    if (options.length >= 8) return;
    const nextLetter = String.fromCharCode(97 + options.length);
    setOptions([...options, { id: nextLetter, text: "" }]);
  }

  function removeOption(idx: number) {
    if (options.length <= (type === "MULTIPLE_SELECTION" ? 3 : 2)) return;
    const removed = options[idx];
    setOptions(options.filter((_, i) => i !== idx));
    setCorrectIds((prev) => prev.filter((id) => id !== removed.id));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (correctIds.length === 0) {
      setError("Please select at least one correct answer.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type,
        prompt,
        options,
        correctOptionIds: correctIds,
        explanation,
        difficulty: difficulty || null,
        keywords: keywordsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };

      const endpoint = isEdit
        ? `/api/v1/banks/${bankId}/questions/${initial!.id}`
        : `/api/v1/banks/${bankId}/questions`;
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to save question");
        return;
      }
      router.push(`/banks/${bankId}`);
      router.refresh();
    } catch {
      setError("Network error while saving question.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="mt-4">
      <h1 className="text-2xl font-bold text-slate-950">
        {isEdit ? "Edit Question" : "Add Question"}
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Every question requires a clear explanation to reinforce conceptual understanding.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="q-type" className="block text-sm font-medium text-slate-800">
              Question Type
            </label>
            <select
              id="q-type"
              value={type}
              onChange={(e) =>
                handleTypeChange(
                  e.target.value as "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE",
                )
              }
              className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="MULTIPLE_CHOICE">Multiple Choice (1 correct)</option>
              <option value="MULTIPLE_SELECTION">Multiple Selection (2+ correct)</option>
              <option value="TRUE_FALSE">True or False</option>
            </select>
          </div>

          <div>
            <label htmlFor="q-diff" className="block text-sm font-medium text-slate-800">
              Difficulty (optional)
            </label>
            <select
              id="q-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as "EASY" | "MEDIUM" | "HARD" | "")}
              className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              <option value="">Unspecified (Standard 100 pts)</option>
              <option value="EASY">Easy (1.0x base)</option>
              <option value="MEDIUM">Medium (1.15x base)</option>
              <option value="HARD">Hard (1.30x base)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="q-prompt" className="block text-sm font-medium text-slate-800">
            Question Prompt <span className="text-red-600">*</span>
          </label>
          <textarea
            id="q-prompt"
            required
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Write a clear, unambiguous academic question..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-800">
              Answer Options &amp; Correct Key <span className="text-red-600">*</span>
            </label>
            {type !== "TRUE_FALSE" && options.length < 8 && (
              <button
                type="button"
                onClick={addOption}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add option
              </button>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            {type === "MULTIPLE_SELECTION"
              ? "Check all correct answers (leave at least one distractor unchecked)."
              : "Select the single correct answer."}
          </p>

          <div className="mt-2.5 space-y-2.5">
            {options.map((opt, idx) => {
              const checked = correctIds.includes(opt.id);
              return (
                <div key={opt.id} className="flex items-center gap-2.5">
                  <input
                    type={type === "MULTIPLE_SELECTION" ? "checkbox" : "radio"}
                    name="correctAnswer"
                    checked={checked}
                    onChange={() => toggleCorrect(opt.id)}
                    aria-label={`Mark option ${opt.id} as correct`}
                    className="h-5 w-5 accent-blue-700 cursor-pointer"
                  />
                  <span className="w-8 font-mono text-xs font-semibold uppercase text-slate-500">
                    {opt.id}
                  </span>
                  <input
                    type="text"
                    required
                    readOnly={type === "TRUE_FALSE"}
                    value={opt.text}
                    onChange={(e) =>
                      setOptions(
                        options.map((o, i) => (i === idx ? { ...o, text: e.target.value } : o)),
                      )
                    }
                    placeholder={`Option ${opt.id.toUpperCase()}`}
                    className={`min-h-10 flex-1 rounded-lg border px-3 text-sm ${
                      type === "TRUE_FALSE" ? "bg-slate-100 text-slate-700" : "bg-white"
                    } ${checked ? "border-emerald-400" : "border-slate-300"}`}
                  />
                  {type !== "TRUE_FALSE" &&
                    options.length > (type === "MULTIPLE_SELECTION" ? 3 : 2) && (
                      <button
                        type="button"
                        onClick={() => removeOption(idx)}
                        aria-label={`Remove option ${opt.id}`}
                        className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="q-expl" className="block text-sm font-medium text-slate-800">
            Explanation / Learning Discussion <span className="text-red-600">*</span>
          </label>
          <textarea
            id="q-expl"
            required
            rows={3}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explain why the correct answer is right and clarify any common misconception..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="q-kw" className="block text-sm font-medium text-slate-800">
            Keywords (comma-separated)
          </label>
          <input
            id="q-kw"
            type="text"
            value={keywordsText}
            onChange={(e) => setKeywordsText(e.target.value)}
            placeholder="e.g., deadlock, coffman-conditions"
            className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link
            href={`/banks/${bankId}`}
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : isEdit ? "Update Question" : "Save Question"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
