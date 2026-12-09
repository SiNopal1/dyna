"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export interface SanitizedQuestion {
  id: string;
  type: "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE";
  prompt: string;
  options: Array<{ id: string; text: string }>;
  difficulty?: "EASY" | "MEDIUM" | "HARD" | null;
  keywords?: string[];
}

interface QuestionCardProps {
  question: SanitizedQuestion;
  selectedIds: string[];
  onToggleOption: (optionId: string) => void;
  onSubmit: () => void;
  submitting?: boolean;
  locked?: boolean;
  revealCorrectIds?: string[] | null;
}

export function QuestionCard({
  question,
  selectedIds,
  onToggleOption,
  onSubmit,
  submitting = false,
  locked = false,
  revealCorrectIds = null,
}: QuestionCardProps) {
  const isMulti = question.type === "MULTIPLE_SELECTION";
  const isRevealed = Array.isArray(revealCorrectIds);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="blue">
          {question.type === "MULTIPLE_CHOICE"
            ? "Multiple Choice"
            : question.type === "MULTIPLE_SELECTION"
              ? "Multiple Selection"
              : "True or False"}
        </Badge>
        {question.difficulty && <Badge tone="slate">{question.difficulty}</Badge>}
        {isMulti && (
          <span className="text-xs font-medium text-slate-500">Select all that apply</span>
        )}
      </div>

      <h2 className="mt-4 text-lg font-bold leading-snug text-slate-950 sm:text-xl">
        {question.prompt}
      </h2>

      <div className="mt-5 space-y-2.5" role={isMulti ? "group" : "radiogroup"}>
        {question.options.map((opt, idx) => {
          const isSelected = selectedIds.includes(opt.id);
          const isCorrectOpt = isRevealed && revealCorrectIds!.includes(opt.id);
          const isWrongSelected = isRevealed && isSelected && !isCorrectOpt;

          let style =
            "border-slate-300 bg-white text-slate-900 hover:border-blue-500 hover:bg-blue-50/40";
          if (isRevealed) {
            if (isCorrectOpt) {
              style = "border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold";
            } else if (isWrongSelected) {
              style = "border-red-400 bg-red-50 text-red-950";
            } else {
              style = "border-slate-200 bg-slate-50 text-slate-600";
            }
          } else if (isSelected) {
            style = "border-blue-700 bg-blue-50 text-blue-950 font-semibold ring-1 ring-blue-700";
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={locked}
              onClick={() => onToggleOption(opt.id)}
              className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors cursor-pointer disabled:cursor-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${style}`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold uppercase ${
                    isSelected
                      ? "border-blue-700 bg-blue-700 text-white"
                      : "border-slate-300 bg-slate-100 text-slate-700"
                  }`}
                >
                  {idx + 1}
                </span>
                <span>{opt.text}</span>
              </div>

              {isRevealed && isCorrectOpt && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              )}
              {isRevealed && isWrongSelected && (
                <XCircle className="h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {!locked && (
        <div className="mt-6 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 hidden sm:inline">
            Tip: Press keys 1–{question.options.length} to select
          </span>
          <Button
            onClick={onSubmit}
            disabled={submitting || selectedIds.length === 0}
            size="lg"
            className="ml-auto w-full sm:w-auto"
          >
            {submitting ? "Checking..." : "Submit Answer"}
          </Button>
        </div>
      )}
    </div>
  );
}
