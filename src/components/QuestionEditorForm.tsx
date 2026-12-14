"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { parseBlankKeyValue, parseNumericAnswer } from "@/lib/game-engine/scoring";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LatexText } from "@/components/ui/LatexText";

export interface QuestionFormInitialData {
  id?: string;
  type: "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE" | "SHORT_ANSWER";
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionIds: string[];
  explanation: string;
  difficulty: "EASY" | "MEDIUM" | "HARD" | "";
}

const DEFAULT_MC_OPTIONS = [
  { id: "a", text: "" },
  { id: "b", text: "" },
  { id: "c", text: "" },
  { id: "d", text: "" },
];

const DEFAULT_SHORT_BLANKS = [{ id: "b1", label: "", answer: "" }];

const TRUE_FALSE_OPTIONS = [
  { id: "true", text: "True" },
  { id: "false", text: "False" },
];

function decodeInitialBlanks(initial?: QuestionFormInitialData) {
  if (!initial || initial.type !== "SHORT_ANSWER") {
    return DEFAULT_SHORT_BLANKS;
  }
  const answerMap = new Map<string, string>();
  for (const entry of initial.correctOptionIds) {
    const parsed = parseBlankKeyValue(entry);
    if (parsed) answerMap.set(parsed.id, parsed.rawValue);
  }
  return initial.options.map((opt) => ({
    id: opt.id,
    label: opt.text,
    answer: answerMap.get(opt.id) ?? "",
  }));
}

export function QuestionEditorForm({
  bankId,
  initial,
}: {
  bankId: string;
  initial?: QuestionFormInitialData;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);

  const [type, setType] = useState<
    "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE" | "SHORT_ANSWER"
  >(initial?.type ?? "MULTIPLE_CHOICE");
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [options, setOptions] = useState<Array<{ id: string; text: string }>>(
    initial?.type === "SHORT_ANSWER" ? DEFAULT_MC_OPTIONS : (initial?.options ?? DEFAULT_MC_OPTIONS),
  );
  const [blanks, setBlanks] = useState<Array<{ id: string; label: string; answer: string }>>(() =>
    decodeInitialBlanks(initial),
  );
  const [correctIds, setCorrectIds] = useState<string[]>(
    initial?.type === "SHORT_ANSWER" ? ["a"] : (initial?.correctOptionIds ?? ["a"]),
  );
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [difficulty, setDifficulty] = useState<"EASY" | "MEDIUM" | "HARD" | "">(
    initial?.difficulty ?? "",
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleTypeChange(
    nextType: "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE" | "SHORT_ANSWER",
  ) {
    setType(nextType);
    if (nextType === "SHORT_ANSWER") {
      if (blanks.length === 0) setBlanks(DEFAULT_SHORT_BLANKS);
      return;
    }
    if (nextType === "TRUE_FALSE") {
      setOptions(TRUE_FALSE_OPTIONS);
      setCorrectIds(["true"]);
    } else if (type === "TRUE_FALSE" || type === "SHORT_ANSWER") {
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

  function addBlank() {
    if (blanks.length >= 6) return;
    let nextNum = blanks.length + 1;
    const usedIds = new Set(blanks.map((b) => b.id));
    while (usedIds.has(`b${nextNum}`)) nextNum += 1;
    setBlanks([...blanks, { id: `b${nextNum}`, label: "", answer: "" }]);
  }

  function removeBlank(idx: number) {
    if (blanks.length <= 1) return;
    setBlanks(blanks.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    let payloadOptions = options;
    let payloadCorrectIds = correctIds;

    if (type === "SHORT_ANSWER") {
      const normalizedOptions: Array<{ id: string; text: string }> = [];
      const normalizedTargets: string[] = [];
      for (let i = 0; i < blanks.length; i += 1) {
        const blank = blanks[i];
        if (!blank.label.trim()) {
          setError(`Blank #${i + 1} label cannot be empty.`);
          return;
        }
        const parsedVal = parseNumericAnswer(blank.answer);
        if (parsedVal === null) {
          setError(`Blank #${i + 1} target must be a valid finite number (or simple fraction like 3/4).`);
          return;
        }
        normalizedOptions.push({ id: blank.id, text: blank.label.trim() });
        normalizedTargets.push(`${blank.id}:${parsedVal}`);
      }
      payloadOptions = normalizedOptions;
      payloadCorrectIds = normalizedTargets;
    } else if (correctIds.length === 0) {
      setError("Please select at least one correct answer.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type,
        prompt,
        options: payloadOptions,
        correctOptionIds: payloadCorrectIds,
        explanation,
        difficulty: difficulty || null,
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
    <Card className="mt-4 shadow-sm">
      <h1 className="font-display text-2xl font-bold text-ink">
        {isEdit ? "Edit Question" : "Add Question"}
      </h1>
      <p className="mt-1 text-sm text-ink-secondary">
        Every question requires a clear explanation to reinforce conceptual understanding. Wrap math
        in{" "}
        <code className="rounded bg-subtle px-1 py-0.5 font-mono text-xs text-ink">$...$</code> for
        inline LaTeX or{" "}
        <code className="rounded bg-subtle px-1 py-0.5 font-mono text-xs text-ink">$$...$$</code>{" "}
        for display equations.
      </p>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="q-type" className="block text-sm font-semibold text-ink">
              Question Type
            </label>
            <select
              id="q-type"
              value={type}
              onChange={(e) =>
                handleTypeChange(
                  e.target.value as
                    | "MULTIPLE_CHOICE"
                    | "MULTIPLE_SELECTION"
                    | "TRUE_FALSE"
                    | "SHORT_ANSWER",
                )
              }
              className="dyna-input mt-1.5 min-h-11 px-3"
            >
              <option value="MULTIPLE_CHOICE">Multiple Choice (1 correct)</option>
              <option value="MULTIPLE_SELECTION">Multiple Selection (2+ correct)</option>
              <option value="TRUE_FALSE">True or False</option>
              <option value="SHORT_ANSWER">Short Answer (1–6 numeric blanks)</option>
            </select>
          </div>

          <div>
            <label htmlFor="q-diff" className="block text-sm font-semibold text-ink">
              Difficulty <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <select
              id="q-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as "EASY" | "MEDIUM" | "HARD" | "")}
              className="dyna-input mt-1.5 min-h-11 px-3"
            >
              <option value="">Unspecified (Standard 100 pts)</option>
              <option value="EASY">Easy (1.0x base)</option>
              <option value="MEDIUM">Medium (1.15x base)</option>
              <option value="HARD">Hard (1.30x base)</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="q-prompt" className="block text-sm font-semibold text-ink">
            Question Prompt <span className="text-[#b91c1c]">*</span>
          </label>
          <textarea
            id="q-prompt"
            required
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Write a clear, unambiguous academic question..."
            className="dyna-input mt-1.5 px-3.5 py-2.5"
          />
        </div>

        {type === "SHORT_ANSWER" ? (
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-semibold text-ink">
                Numeric Blanks &amp; Target Values <span className="text-[#b91c1c]">*</span>
              </label>
              {blanks.length < 6 && (
                <button
                  type="button"
                  onClick={addBlank}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline dark:text-[#93bce8]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add blank
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              Add 1 to 6 numeric blanks. Proximity scoring rewards close estimates and gives a bonus
              for exact matches.
            </p>

            <div className="mt-3 space-y-2.5">
              {blanks.map((blank, idx) => (
                <div key={blank.id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <span className="w-8 shrink-0 font-mono text-xs font-bold uppercase text-ink-muted">
                    #{idx + 1}
                  </span>
                  <input
                    type="text"
                    required
                    value={blank.label}
                    onChange={(e) =>
                      setBlanks(
                        blanks.map((b, i) => (i === idx ? { ...b, label: e.target.value } : b)),
                      )
                    }
                    placeholder={`Blank label (e.g. Value of $x$)`}
                    className="dyna-input min-h-11 flex-1 px-3"
                  />
                  <input
                    type="text"
                    required
                    inputMode="decimal"
                    value={blank.answer}
                    onChange={(e) =>
                      setBlanks(
                        blanks.map((b, i) => (i === idx ? { ...b, answer: e.target.value } : b)),
                      )
                    }
                    placeholder="Target number (e.g. 4, -2.5)"
                    className="dyna-input min-h-11 w-full px-3 font-mono sm:w-44"
                  />
                  {blanks.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeBlank(idx)}
                      aria-label={`Remove blank ${idx + 1}`}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:border-[#fecaca] hover:bg-[#fef2f2] hover:text-[#b91c1c] dark:hover:bg-[#2d1215] dark:hover:text-[#fca5a5]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between">
              <label className="block text-sm font-semibold text-ink">
                Answer Options &amp; Correct Key <span className="text-[#b91c1c]">*</span>
              </label>
              {type !== "TRUE_FALSE" && options.length < 8 && (
                <button
                  type="button"
                  onClick={addOption}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline dark:text-[#93bce8]"
                >
                  <Plus className="h-3.5 w-3.5" /> Add option
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">
              {type === "MULTIPLE_SELECTION"
                ? "Check all correct answers (leave at least one distractor unchecked)."
                : "Select the single correct answer."}
            </p>

            <div className="mt-3 space-y-2.5">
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
                      className="h-5 w-5 accent-brand"
                    />
                    <span className="w-8 font-mono text-xs font-bold uppercase text-ink-muted">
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
                      className={`dyna-input min-h-11 flex-1 px-3 ${
                        type === "TRUE_FALSE" ? "bg-subtle text-ink-secondary" : ""
                      } ${checked ? "!border-[#15803d]" : ""}`}
                    />
                    {type !== "TRUE_FALSE" &&
                      options.length > (type === "MULTIPLE_SELECTION" ? 3 : 2) && (
                        <button
                          type="button"
                          onClick={() => removeOption(idx)}
                          aria-label={`Remove option ${opt.id}`}
                          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line text-ink-muted transition-colors hover:border-[#fecaca] hover:bg-[#fef2f2] hover:text-[#b91c1c] dark:hover:bg-[#2d1215] dark:hover:text-[#fca5a5]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label htmlFor="q-expl" className="block text-sm font-semibold text-ink">
            Explanation / Learning Discussion <span className="text-[#b91c1c]">*</span>
          </label>
          <textarea
            id="q-expl"
            required
            rows={3}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explain why the correct answer is right and clarify any common misconception..."
            className="dyna-input mt-1.5 px-3.5 py-2.5"
          />
        </div>

        {(prompt.includes("$") ||
          explanation.includes("$") ||
          (type === "SHORT_ANSWER"
            ? blanks.some((b) => b.label.includes("$"))
            : options.some((o) => o.text.includes("$")))) && (
          <div className="rounded-lg border border-line-strong bg-subtle/40 p-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Live LaTeX Preview
            </p>
            {prompt.trim() && (
              <p className="mt-2 text-sm font-semibold text-ink">
                <LatexText text={prompt} />
              </p>
            )}
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {type === "SHORT_ANSWER"
                ? blanks
                    .filter((b) => b.label.trim())
                    .map((blank, idx) => (
                      <div
                        key={blank.id}
                        className="rounded border border-[#bbf7d0] bg-[#ecfdf3] px-3 py-2 text-xs font-semibold text-[#14532d] dark:border-[#166534] dark:bg-[#0f291c] dark:text-[#bbf7d0]"
                      >
                        <span className="font-mono font-bold">#{idx + 1}</span>{" "}
                        <LatexText text={blank.label} inline /> ={" "}
                        <span className="font-mono">{blank.answer || "?"}</span>
                      </div>
                    ))
                : options
                    .filter((o) => o.text.trim())
                    .map((opt) => (
                      <div
                        key={opt.id}
                        className={`rounded border px-3 py-2 text-xs ${
                          correctIds.includes(opt.id)
                            ? "border-[#bbf7d0] bg-[#ecfdf3] font-semibold text-[#14532d] dark:border-[#166534] dark:bg-[#0f291c] dark:text-[#bbf7d0]"
                            : "border-line bg-surface text-ink-secondary"
                        }`}
                      >
                        <span className="font-mono font-bold uppercase">{opt.id}.</span>{" "}
                        <LatexText text={opt.text} inline />
                      </div>
                    ))}
            </div>
            {explanation.trim() && (
              <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                <strong className="text-ink">Explanation:</strong>{" "}
                <LatexText text={explanation} />
              </p>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 border-t border-line pt-5">
          <Link
            href={`/banks/${bankId}`}
            className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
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
