"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Infinity as InfinityIcon, Play, Shuffle, Swords, Timer } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getOrCreateGuestToken, getSavedGuestName, saveGuestName } from "@/lib/guestToken";
import { SINGLE_PLAYER_MODES, type SinglePlayerModeKey } from "@/lib/game-engine/modes";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

const TIMER_OPTIONS = [
  { value: 0, label: "Untimed", sub: "Study mode" },
  { value: 20, label: "20s", sub: "Fast" },
  { value: 30, label: "30s", sub: "Standard" },
  { value: 45, label: "45s", sub: "Deep" },
  { value: 60, label: "60s", sub: "Extended" },
];

function PlayConfigContent() {
  const { bankId } = useParams<{ bankId: string }>();
  const searchParams = useSearchParams();
  const shareCode = searchParams.get("code");
  const router = useRouter();

  const [bankTitle, setBankTitle] = useState<string>("");
  const [maxQuestions, setMaxQuestions] = useState<number>(10);
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState<number>(30);
  const [shuffle, setShuffle] = useState<boolean>(true);
  const [gameMode, setGameMode] = useState<SinglePlayerModeKey>("CLASSIC");
  const [isGuest, setIsGuest] = useState<boolean>(true);
  const [guestName, setGuestName] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [starting, setStarting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setGuestName(getSavedGuestName());
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setIsGuest(!user);

      if (shareCode) {
        const { data } = await supabase.rpc("get_bank_by_share_code", { p_share_code: shareCode });
        if (data) {
          setBankTitle(data.title);
          setMaxQuestions(data.questionCount);
          setQuestionCount(Math.min(10, data.questionCount));
          setLoading(false);
          return;
        }
      }

      const { data: bank } = await supabase
        .from("question_banks")
        .select("title, question_count")
        .eq("id", bankId)
        .maybeSingle();

      if (bank) {
        setBankTitle(bank.title);
        setMaxQuestions(bank.question_count);
        setQuestionCount(Math.min(10, bank.question_count));
      } else {
        setError("Question bank not found or private.");
      }
      setLoading(false);
    }
    load();
  }, [bankId, shareCode]);

  async function handleStart(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStarting(true);
    try {
      const guestToken = isGuest ? getOrCreateGuestToken() : null;
      if (isGuest && guestName.trim()) saveGuestName(guestName);

      const res = await fetch("/api/v1/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankId,
          shareCode,
          guestToken,
          guestName: isGuest ? guestName || "Guest Learner" : null,
          config: { questionCount, timeLimitSeconds, shuffle, gameMode },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to start session");
        return;
      }
      router.push(`/play/session/${json.sessionId}`);
    } catch {
      setError("Network error while starting quiz.");
    } finally {
      setStarting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <Card className="py-10 text-center text-sm text-ink-secondary">
          Loading quiz setup...
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <Card className="shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <Badge tone="blue">Single-Player Setup</Badge>
          <span className="font-mono text-xs font-semibold text-ink-muted">
            {maxQuestions} question{maxQuestions === 1 ? "" : "s"} available
          </span>
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
          {bankTitle || "Configure Quiz"}
        </h1>
        {isGuest && (
          <p className="mt-2.5 rounded-lg border border-brand/25 bg-brand-soft px-3.5 py-2 text-xs text-ink-secondary">
            Playing as <strong className="text-ink">Guest</strong>. Sign in or create an account to
            earn persistent XP and track level progress.
          </p>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleStart} className="mt-6 space-y-5">
          {isGuest && (
            <div>
              <label htmlFor="guest-name" className="block text-sm font-semibold text-ink">
                Display Name <span className="font-normal text-ink-muted">(optional)</span>
              </label>
              <input
                id="guest-name"
                type="text"
                maxLength={28}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Your display name"
                className="dyna-input mt-1.5 min-h-11 px-3.5"
              />
            </div>
          )}

          {gameMode === "ENDLESS" ? (
            <div className="rounded-lg border border-brand/30 bg-brand-soft/60 px-4 py-3 text-sm">
              <div className="flex items-center gap-2 font-semibold text-ink">
                <InfinityIcon className="h-4 w-4 text-brand dark:text-[#93bce8]" aria-hidden="true" />
                Unlimited Questions
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                Questions can repeat infinitely across cycles with fresh option shuffles. After
                answering, scroll down to move to the next question, and click{" "}
                <strong className="text-ink">Finish &amp; Score</strong> anytime to view your
                results.
              </p>
            </div>
          ) : (
            <div>
              <label htmlFor="q-count" className="block text-sm font-semibold text-ink">
                Number of Questions
              </label>
              <input
                id="q-count"
                type="number"
                min={1}
                max={Math.max(1, maxQuestions)}
                value={questionCount}
                onChange={(e) =>
                  setQuestionCount(Math.max(1, Math.min(maxQuestions, Number(e.target.value) || 1)))
                }
                className="dyna-input mt-1.5 min-h-11 px-3.5 font-mono font-semibold"
              />
            </div>
          )}

          <div>
            <span className="block text-sm font-semibold text-ink">Game Mode</span>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
              {SINGLE_PLAYER_MODES.map((m) => {
                const active = gameMode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setGameMode(m.key)}
                    className={`flex min-h-16 min-w-0 flex-col items-start rounded-lg border p-3 text-left transition-colors active:scale-[0.99] ${
                      active
                        ? "border-brand bg-brand-soft text-ink ring-1 ring-brand"
                        : "border-line-strong bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    <div className="flex w-full min-w-0 items-center justify-between gap-2">
                      <span className="truncate font-display text-sm font-bold text-ink">{m.name}</span>
                      <Badge tone={active ? "blue" : "slate"} className="shrink-0">
                        {m.badge}
                      </Badge>
                    </div>
                    <span className="mt-1 text-xs text-ink-muted">{m.tagline}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
              <Timer className="h-4 w-4 text-brand dark:text-[#93bce8]" aria-hidden="true" />
              Time per Question
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {TIMER_OPTIONS.map((opt) => {
                const active = timeLimitSeconds === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setTimeLimitSeconds(opt.value)}
                    className={`flex min-h-13 flex-col items-center justify-center rounded-lg border px-2 py-2 text-center transition-colors ${
                      active
                        ? "border-brand bg-brand-soft text-ink ring-1 ring-brand"
                        : "border-line-strong bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
                    }`}
                  >
                    <span className="font-mono text-sm font-bold">{opt.label}</span>
                    <span className="text-[10px] text-ink-muted">{opt.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between rounded-lg border border-line bg-subtle/50 px-4 py-3 text-sm font-medium text-ink hover:bg-subtle">
            <span className="flex items-center gap-2">
              <Shuffle className="h-4 w-4 text-brand dark:text-[#93bce8]" aria-hidden="true" />
              Shuffle question order
            </span>
            <input
              type="checkbox"
              checked={shuffle}
              onChange={(e) => setShuffle(e.target.checked)}
              className="h-4 w-4 accent-brand"
            />
          </label>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <Button type="submit" size="lg" disabled={starting || maxQuestions === 0} className="flex-1">
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              {starting ? "Starting..." : "Start Quiz"}
            </Button>
            <Link
              href={`/pvp?bankId=${bankId}${shareCode ? `&code=${encodeURIComponent(shareCode)}` : ""}`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-signal hover:bg-signal-soft hover:text-signal"
            >
              <Swords className="h-4 w-4" aria-hidden="true" />
              Challenge in PvP
            </Link>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default function PlayConfigPage() {
  return (
    <Suspense
      fallback={<div className="p-10 text-center text-sm text-ink-secondary">Loading quiz setup...</div>}
    >
      <PlayConfigContent />
    </Suspense>
  );
}
