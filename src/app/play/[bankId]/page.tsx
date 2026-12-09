"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Play, Swords } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getOrCreateGuestToken, getSavedGuestName, saveGuestName } from "@/lib/guestToken";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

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
          config: { questionCount, timeLimitSeconds, shuffle },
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
    return <div className="mx-auto max-w-xl px-4 py-12 text-sm text-slate-600">Loading quiz setup...</div>;
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <Card>
        <Badge tone="blue">Single-Player Setup</Badge>
        <h1 className="mt-3 text-2xl font-bold text-slate-950">{bankTitle || "Configure Quiz"}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {maxQuestions} question{maxQuestions === 1 ? "" : "s"} available in this bank.
          {isGuest && " Playing as Guest (XP is saved only for signed-in accounts)."}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleStart} className="mt-5 space-y-5">
          {isGuest && (
            <div>
              <label htmlFor="guest-name" className="block text-sm font-medium text-slate-800">
                Display Name (optional)
              </label>
              <input
                id="guest-name"
                type="text"
                maxLength={28}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Guest Learner"
                className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="q-count" className="block text-sm font-medium text-slate-800">
                Number of Questions
              </label>
              <input
                id="q-count"
                type="number"
                min={1}
                max={Math.max(1, maxQuestions)}
                value={questionCount}
                onChange={(e) => setQuestionCount(Math.max(1, Math.min(maxQuestions, Number(e.target.value) || 1)))}
                className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>

            <div>
              <label htmlFor="timer" className="block text-sm font-medium text-slate-800">
                Time per Question
              </label>
              <select
                id="timer"
                value={timeLimitSeconds}
                onChange={(e) => setTimeLimitSeconds(Number(e.target.value))}
                className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value={0}>Untimed (Study mode, no speed bonus)</option>
                <option value={20}>20 seconds</option>
                <option value={30}>30 seconds (Standard)</option>
                <option value={45}>45 seconds</option>
                <option value={60}>60 seconds</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={shuffle}
              onChange={(e) => setShuffle(e.target.checked)}
              className="h-4 w-4 accent-blue-700"
            />
            Shuffle question order
          </label>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <Button type="submit" size="lg" disabled={starting || maxQuestions === 0} className="flex-1">
              <Play className="h-4 w-4" aria-hidden="true" />
              {starting ? "Starting..." : "Start Quiz"}
            </Button>
            <Link
              href={`/pvp?bankId=${bankId}${shareCode ? `&code=${encodeURIComponent(shareCode)}` : ""}`}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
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
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-600">Loading...</div>}>
      <PlayConfigContent />
    </Suspense>
  );
}
