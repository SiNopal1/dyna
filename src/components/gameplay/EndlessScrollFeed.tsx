"use client";

import { useCallback, useEffect, useRef } from "react";
import { CheckCircle2, ChevronDown, Info, XCircle } from "lucide-react";
import type { SuperpowerKey, SuperpowerState } from "@/lib/game-engine/gameConfig";
import { QuestionCard, type SanitizedQuestion } from "@/components/gameplay/QuestionCard";
import { SuperpowerBar } from "@/components/gameplay/SuperpowerBar";
import { Badge, Card } from "@/components/ui/Card";
import { LatexText } from "@/components/ui/LatexText";

export interface EndlessFeedback {
  isCorrect: boolean;
  isPartial: boolean;
  correctnessRatio: number;
  correctOptionIds: string[];
  explanation: string;
  basePoints: number;
  speedBonus: number;
  streakMultiplier: number;
  superpowerMultiplier: number;
  pointsAwarded: number;
  streakAfter: number;
}

export interface EndlessSlide {
  turnIndex: number;
  cycle: number;
  question: SanitizedQuestion;
  selectedIds: string[];
  shortAnswerValues?: Record<string, string>;
  feedback: EndlessFeedback | null;
}

interface EndlessScrollFeedProps {
  slides: EndlessSlide[];
  activeTurnIndex: number;
  superpowerState: SuperpowerState;
  submitting: boolean;
  error: string | null;
  onActiveTurnChange: (turnIndex: number) => void;
  onToggleOption: (turnIndex: number, optionId: string) => void;
  onShortAnswerChange?: (turnIndex: number, blankId: string, value: string) => void;
  onSubmit: (turnIndex: number) => void;
  onActivateSuperpower: (power: SuperpowerKey) => void;
  scrollToTurnRef?: React.MutableRefObject<((turnIndex: number) => void) | null>;
}

export function EndlessScrollFeed({
  slides,
  activeTurnIndex,
  superpowerState,
  submitting,
  error,
  onActiveTurnChange,
  onToggleOption,
  onShortAnswerChange,
  onSubmit,
  onActivateSuperpower,
  scrollToTurnRef,
}: EndlessScrollFeedProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Map<number, HTMLElement>>(new Map());

  const scrollToTurn = useCallback((turnIndex: number) => {
    const el = slideRefs.current.get(turnIndex);
    if (!el) return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  useEffect(() => {
    if (scrollToTurnRef) {
      scrollToTurnRef.current = scrollToTurn;
    }
    return () => {
      if (scrollToTurnRef) {
        scrollToTurnRef.current = null;
      }
    };
  }, [scrollToTurn, scrollToTurnRef]);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (
            entry.isIntersecting &&
            (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio)
          ) {
            bestEntry = entry;
          }
        }
        if (bestEntry) {
          const raw = bestEntry.target.getAttribute("data-turn-index");
          if (raw !== null) {
            const parsed = Number(raw);
            if (!Number.isNaN(parsed)) {
              onActiveTurnChange(parsed);
            }
          }
        }
      },
      {
        root,
        threshold: [0.55, 0.75],
      },
    );

    slideRefs.current.forEach((el) => observer.observe(el));

    return () => observer.disconnect();
  }, [slides.length, onActiveTurnChange]);

  const latestSlide = slides[slides.length - 1];
  const isViewingHistory =
    latestSlide && !latestSlide.feedback && activeTurnIndex < latestSlide.turnIndex;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {error && (
        <div
          role="alert"
          className="mx-auto mt-2 w-full max-w-4xl shrink-0 px-3 sm:px-5"
        >
          <div className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-xs text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]">
            {error}
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        aria-label="Endless question feed"
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain snap-y snap-proximity sm:snap-mandatory"
      >
        {slides.map((slide, idx) => {
          const isAnswered = Boolean(slide.feedback);
          const nextSlide = idx < slides.length - 1 ? slides[idx + 1] : null;
          const isCurrentLive = !isAnswered && idx === slides.length - 1;

          return (
            <section
              key={slide.turnIndex}
              data-turn-index={slide.turnIndex}
              ref={(node) => {
                if (node) {
                  slideRefs.current.set(slide.turnIndex, node);
                } else {
                  slideRefs.current.delete(slide.turnIndex);
                }
              }}
              aria-label={`Question ${slide.turnIndex + 1}`}
              className={`mx-auto flex min-h-full w-full max-w-4xl snap-start sm:snap-always flex-col justify-center gap-2.5 px-3 py-3 sm:px-5 sm:py-4 ${
                isViewingHistory ? "pb-20" : "pb-6 sm:pb-4"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-ink">
                    Q #{slide.turnIndex + 1}
                  </span>
                  {slide.cycle > 1 && (
                    <Badge tone="amber">Cycle {slide.cycle}</Badge>
                  )}
                </div>
                <span className="font-mono text-[11px] uppercase tracking-wide text-ink-muted">
                  {isAnswered ? "Answered" : "Current"}
                </span>
              </div>

              {isCurrentLive && (
                <SuperpowerBar
                  state={superpowerState}
                  disabled={submitting}
                  compact
                  orientation="horizontal"
                  onActivate={onActivateSuperpower}
                />
              )}

              <QuestionCard
                question={slide.question}
                selectedIds={slide.selectedIds}
                onToggleOption={(optId) => onToggleOption(slide.turnIndex, optId)}
                shortAnswerValues={slide.shortAnswerValues ?? {}}
                onShortAnswerChange={(blankId, val) =>
                  onShortAnswerChange?.(slide.turnIndex, blankId, val)
                }
                onSubmit={() => onSubmit(slide.turnIndex)}
                submitting={submitting && isCurrentLive}
                locked={isAnswered}
                revealCorrectIds={slide.feedback?.correctOptionIds ?? null}
                compact
              />

              {slide.feedback && (
                <Card
                  className={`shrink-0 p-3 sm:p-4 ${
                    slide.feedback.isCorrect
                      ? "border-[#15803d] bg-[#ecfdf3] dark:border-[#166534] dark:bg-[#0f291c]"
                      : slide.feedback.isPartial
                        ? "border-[#d97706] bg-[#fffbeb] dark:border-[#78350f] dark:bg-[#2b200c]"
                        : "border-[#b91c1c] bg-[#fef2f2] dark:border-[#7f1d1d] dark:bg-[#2d1215]"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    {slide.feedback.isCorrect ? (
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d] dark:text-[#4ade80]"
                        aria-hidden="true"
                      />
                    ) : slide.feedback.isPartial ? (
                      <Info
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#b45309] dark:text-[#fbbf24]"
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#b91c1c] dark:text-[#fca5a5]"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-ink">
                          {slide.feedback.isCorrect
                            ? "Correct!"
                            : slide.feedback.isPartial
                              ? `Partially Correct (${Math.round(slide.feedback.correctnessRatio * 100)}%)`
                              : "Incorrect"}
                        </h3>
                        <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-ink tabular-nums">
                          +{slide.feedback.pointsAwarded} pts
                        </span>
                        {slide.feedback.speedBonus > 0 && (
                          <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-[#15803d] dark:text-[#4ade80] tabular-nums">
                            Speed +{slide.feedback.speedBonus}
                          </span>
                        )}
                        <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary tabular-nums">
                          ×{slide.feedback.streakMultiplier.toFixed(1)}
                        </span>
                        {slide.feedback.superpowerMultiplier > 1 && (
                          <span className="rounded border border-signal/40 bg-signal-soft px-2 py-0.5 font-mono text-[11px] font-bold text-signal tabular-nums">
                            Power ×{slide.feedback.superpowerMultiplier}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary sm:text-sm">
                        <LatexText text={slide.feedback.explanation} />
                      </p>
                    </div>
                  </div>
                </Card>
              )}

              {isAnswered && nextSlide && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => scrollToTurn(nextSlide.turnIndex)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-2 text-xs font-semibold text-ink-secondary transition-colors hover:border-brand hover:bg-brand-soft hover:text-ink active:scale-[0.98]"
                  >
                    <ChevronDown className="h-4 w-4 text-brand dark:text-[#93bce8]" aria-hidden="true" />
                    <span>Scroll down for Question #{nextSlide.turnIndex + 1}</span>
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>

      {isViewingHistory && latestSlide && (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3">
          <button
            type="button"
            onClick={() => scrollToTurn(latestSlide.turnIndex)}
            className="pointer-events-auto inline-flex min-h-11 items-center gap-1.5 rounded-full border border-brand bg-brand px-4 py-2 text-xs font-semibold text-brand-ink shadow-md transition-colors hover:bg-brand-hover active:scale-[0.98]"
          >
            <ChevronDown className="h-4 w-4" aria-hidden="true" />
            Jump to Live Q #{latestSlide.turnIndex + 1}
          </button>
        </div>
      )}
    </div>
  );
}
