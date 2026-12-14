"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LatexText } from "@/components/ui/LatexText";

export interface SanitizedQuestion {
  id: string;
  type: "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE";
  prompt: string;
  options: Array<{ id: string; text: string }>;
  difficulty?: "EASY" | "MEDIUM" | "HARD" | null;
}

interface QuestionCardProps {
  question: SanitizedQuestion;
  selectedIds: string[];
  onToggleOption: (optionId: string) => void;
  onSubmit: () => void;
  submitting?: boolean;
  locked?: boolean;
  revealCorrectIds?: string[] | null;
  compact?: boolean;
}

export function QuestionCard({
  question,
  selectedIds,
  onToggleOption,
  onSubmit,
  submitting = false,
  locked = false,
  revealCorrectIds = null,
  compact = false,
}: QuestionCardProps) {
  const isMulti = question.type === "MULTIPLE_SELECTION";
  const isRevealed = Array.isArray(revealCorrectIds);

  const difficultyTone =
    question.difficulty === "HARD"
      ? "red"
      : question.difficulty === "MEDIUM"
        ? "amber"
        : question.difficulty === "EASY"
          ? "emerald"
          : "slate";

  return (
    <div
      className={`min-w-0 shrink-0 rounded border border-line-strong bg-surface neon-card-ring ${
        compact ? "flex flex-col p-3.5 sm:p-4" : "p-5 sm:p-7"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="blue">
          {question.type === "MULTIPLE_CHOICE"
            ? "Multiple Choice"
            : question.type === "MULTIPLE_SELECTION"
              ? "Multiple Selection"
              : "True or False"}
        </Badge>
        {question.difficulty && <Badge tone={difficultyTone}>{question.difficulty}</Badge>}
        {isMulti && (
          <span className="text-xs font-medium text-ink-muted">Select all that apply</span>
        )}
      </div>

      <h2
        className={
          compact
            ? "mt-2 font-display text-[clamp(0.95rem,2.2vw,1.2rem)] font-semibold leading-snug text-ink [overflow-wrap:anywhere]"
            : "mt-4 font-display text-xl font-semibold leading-snug text-ink sm:text-2xl [overflow-wrap:anywhere]"
        }
      >
        <LatexText text={question.prompt} />
      </h2>

      <div
        className={
          compact
            ? "mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2"
            : "mt-6 space-y-2.5"
        }
        role={isMulti ? "group" : "radiogroup"}
      >
        {question.options.map((opt, idx) => {
          const isSelected = selectedIds.includes(opt.id);
          const isCorrectOpt = isRevealed && revealCorrectIds!.includes(opt.id);
          const isWrongSelected = isRevealed && isSelected && !isCorrectOpt;

          let cardStyle =
            "border-line-strong bg-subtle/50 text-ink hover:border-[#285d49] hover:bg-brand-soft/60";
          let keycapStyle = "border-line-strong bg-surface text-ink-secondary";

          if (isRevealed) {
            if (isCorrectOpt) {
              cardStyle =
                "border-[#285d49] bg-[#102920] text-[#cae6dc] font-semibold light:bg-[#e6f4ee] light:text-[#1d4738]";
              keycapStyle = "border-[#285d49] bg-[#285d49] text-white";
            } else if (isWrongSelected) {
              cardStyle =
                "border-[#7f1d1d] bg-[#2b1215] text-[#fca5a5] light:bg-[#fef2f2] light:text-[#b91c1c]";
              keycapStyle = "border-[#b91c1c] bg-[#b91c1c] text-white";
            } else {
              cardStyle = "border-line bg-subtle/30 text-ink-muted opacity-75";
              keycapStyle = "border-line bg-subtle text-ink-muted";
            }
          } else if (isSelected) {
            cardStyle = "border-brand bg-brand-soft text-ink font-semibold ring-1 ring-brand";
            keycapStyle = "border-brand bg-brand text-brand-ink";
          }

          return (
            <button
              key={opt.id}
              type="button"
              disabled={locked}
              onClick={() => onToggleOption(opt.id)}
              className={`flex min-w-0 w-full items-center justify-between gap-2.5 rounded border text-left transition-all duration-150 active:scale-[0.99] ${
                compact
                  ? "min-h-11 px-3 py-2 text-sm"
                  : "min-h-13 px-4 py-3 text-sm sm:text-[15px]"
              } ${cardStyle}`}
            >
              <div className={`flex min-w-0 items-center ${compact ? "gap-2.5" : "gap-3.5"}`}>
                <span
                  className={`flex shrink-0 items-center justify-center rounded border font-mono text-xs font-semibold uppercase ${
                    compact ? "h-6 w-6" : "h-7 w-7"
                  } ${keycapStyle}`}
                >
                  {idx + 1}
                </span>
                <span className="min-w-0 leading-snug [overflow-wrap:anywhere]">
                  <LatexText text={opt.text} inline />
                </span>
              </div>

              {isRevealed && isCorrectOpt && (
                <CheckCircle2
                  className="h-5 w-5 shrink-0 text-[#cae6dc] light:text-[#285d49]"
                  aria-hidden="true"
                />
              )}
              {isRevealed && isWrongSelected && (
                <XCircle
                  className="h-5 w-5 shrink-0 text-[#fca5a5] light:text-[#b91c1c]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {!locked && (
        <div
          className={`flex items-center justify-between gap-3 border-t border-line ${
            compact ? "mt-3 pt-3" : "mt-6 pt-5"
          }`}
        >
          <span className="hidden items-center gap-1.5 text-xs text-ink-muted sm:inline-flex">
            <kbd className="rounded border border-line-strong bg-subtle px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary">
              1–{question.options.length}
            </kbd>
            to select ·
            <kbd className="rounded border border-line-strong bg-subtle px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary">
              Enter
            </kbd>
            to submit
          </span>
          <Button
            onClick={onSubmit}
            disabled={submitting || selectedIds.length === 0}
            size={compact ? "md" : "lg"}
            className="ml-auto min-h-11 w-full sm:w-auto"
          >
            {submitting ? "Checking..." : "Submit Answer"}
          </Button>
        </div>
      )}
    </div>
  );
}
