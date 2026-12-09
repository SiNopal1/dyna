"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Flame,
  LogOut,
  Swords,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getOrCreateGuestToken, getSavedGuestName } from "@/lib/guestToken";
import type { SuperpowerKey, SuperpowerState } from "@/lib/game-engine/gameConfig";
import { createInitialSuperpowerState } from "@/lib/game-engine/superpowers";
import { QuestionCard, type SanitizedQuestion } from "@/components/gameplay/QuestionCard";
import { SuperpowerBar } from "@/components/gameplay/SuperpowerBar";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface PvpParticipant {
  id: string;
  userId: string | null;
  displayName: string;
  isHost: boolean;
  isReady: boolean;
  advanceReady: boolean;
  score: number;
  correctCount: number;
  incorrectCount: number;
  partialCount: number;
  currentStreak: number;
  highestStreak: number;
  totalResponseMs: number;
  superpowerState: SuperpowerState;
  connectionStatus: "CONNECTED" | "DISCONNECTED" | "LEFT";
  disconnectedAt: string | null;
  xpEarned: number;
}

interface PvpRoomState {
  id: string;
  roomCode: string;
  bankId: string;
  bankTitle: string;
  status: "LOBBY" | "IN_PROGRESS" | "ROUND_FEEDBACK" | "COMPLETED" | "CANCELLED";
  config: { questionCount: number; timeLimitSeconds: number; shuffle: boolean };
  currentIndex: number;
  totalQuestions: number;
  roundStartedAt: string | null;
  roundEndsAt: string | null;
  feedbackEndsAt: string | null;
  winnerParticipantId: string | null;
  serverNow: string;
  participants: PvpParticipant[];
  question: SanitizedQuestion | null;
  roundAnswers: Array<{
    participantId: string;
    isCorrect: boolean;
    correctnessRatio: number;
    pointsAwarded: number;
    streakAfter: number;
    selectedOptionIds: string[];
  }>;
  reveal: { correctOptionIds: string[]; explanation: string } | null;
  reviewAnswers: Array<{
    questionId: string;
    prompt: string;
    options: Array<{ id: string; text: string }>;
    correctOptionIds: string[];
    explanation: string;
    isCorrect: boolean;
    pointsAwarded: number;
  }>;
}

export default function PvpRoomPage() {
  const { roomCode } = useParams<{ roomCode: string }>();
  const normalizedCode = roomCode.toUpperCase();
  const router = useRouter();

  const [participantId, setParticipantId] = useState<string | null>(null);
  const [room, setRoom] = useState<PvpRoomState | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastRoundIndexRef = useRef<number>(-1);

  const fetchRoomState = useCallback(
    async (pid: string | null) => {
      const guestToken = getOrCreateGuestToken();
      const qs = pid ? `?participantId=${encodeURIComponent(pid)}` : "";
      const res = await fetch(`/api/v1/pvp/rooms/${normalizedCode}${qs}`, {
        headers: { "x-guest-token": guestToken },
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not load PvP room");
        return;
      }
      setRoom(json);
      if (json.currentIndex !== lastRoundIndexRef.current && json.status === "IN_PROGRESS") {
        lastRoundIndexRef.current = json.currentIndex;
        setSelectedIds([]);
      }
    },
    [normalizedCode],
  );

  // Initial load & auto-join/reconnect if arriving directly via invite link
  useEffect(() => {
    let cancelled = false;
    async function init() {
      const storedPid = window.sessionStorage.getItem(`dyna_pvp_pid_${normalizedCode}`);
      if (storedPid) {
        if (!cancelled) setParticipantId(storedPid);
        await fetchRoomState(storedPid);
        return;
      }

      const guestToken = getOrCreateGuestToken();
      const joinRes = await fetch("/api/v1/pvp/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: normalizedCode,
          guestToken,
          displayName: getSavedGuestName() || "Player 2",
        }),
      });
      const joinJson = await joinRes.json();
      if (joinRes.ok && joinJson.participantId) {
        window.sessionStorage.setItem(`dyna_pvp_pid_${normalizedCode}`, joinJson.participantId);
        if (!cancelled) setParticipantId(joinJson.participantId);
        await fetchRoomState(joinJson.participantId);
      } else {
        await fetchRoomState(null);
        if (!joinRes.ok && !cancelled) {
          setError(joinJson.error || "Unable to join room");
        }
      }
    }
    init();
    return () => {
      cancelled = true;
    };
  }, [normalizedCode, fetchRoomState]);

  const sendAction = useCallback(
    async (payload: Record<string, unknown>) => {
      if (!room || !participantId) return null;
      const guestToken = getOrCreateGuestToken();
      const res = await fetch(`/api/v1/pvp/rooms/${normalizedCode}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          roomId: room.id,
          participantId,
          guestToken,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Action failed");
        return null;
      }
      await fetchRoomState(participantId);
      return json;
    },
    [room, participantId, normalizedCode, fetchRoomState],
  );

  // Subscribe to Supabase Realtime + Presence
  useEffect(() => {
    if (!room?.id) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`pvp-room-${room.id}`, {
        config: { presence: { key: participantId || "observer" } },
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pvp_rooms", filter: `id=eq.${room.id}` },
        () => {
          fetchRoomState(participantId);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pvp_participants", filter: `room_id=eq.${room.id}` },
        () => {
          fetchRoomState(participantId);
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pvp_round_answers", filter: `room_id=eq.${room.id}` },
        () => {
          fetchRoomState(participantId);
        },
      )
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED" && participantId) {
          await channel.track({ participantId, onlineAt: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [room?.id, participantId, fetchRoomState]);

  // Mark disconnected if tab unloads, or connected on mount
  useEffect(() => {
    if (!room?.id || !participantId) return;
    const onUnload = () => {
      const guestToken = getOrCreateGuestToken();
      navigator.sendBeacon(
        `/api/v1/pvp/rooms/${normalizedCode}/action`,
        new Blob(
          [
            JSON.stringify({
              action: "connection",
              roomId: room.id,
              participantId,
              status: "DISCONNECTED",
              guestToken,
            }),
          ],
          { type: "application/json" },
        ),
      );
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [room?.id, participantId, normalizedCode]);

  // Synchronized countdown & server round advancement check
  useEffect(() => {
    if (!room || !participantId) return;
    if (room.status !== "IN_PROGRESS" && room.status !== "ROUND_FEEDBACK") return;

    const targetIso = room.status === "IN_PROGRESS" ? room.roundEndsAt : room.feedbackEndsAt;
    if (!targetIso) return;

    let advancedCalled = false;
    const tick = () => {
      const diffMs = new Date(targetIso).getTime() - Date.now();
      setSecondsLeft(Math.max(0, Math.ceil(diffMs / 1000)));
      if (diffMs <= -400 && !advancedCalled) {
        advancedCalled = true;
        sendAction({ action: "advance", markReady: false });
      }
    };
    tick();
    const id = setInterval(tick, 350);
    return () => clearInterval(id);
  }, [room, participantId, sendAction]);

  if (!room) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <Card>
          <p className="text-sm text-slate-600">{error || "Connecting to PvP room..."}</p>
        </Card>
      </div>
    );
  }

  const me = room.participants.find((p) => p.id === participantId) || null;
  const opponent = room.participants.find((p) => p.id !== participantId) || null;
  const myAnswer = room.roundAnswers.find((a) => a.participantId === participantId) || null;
  const oppAnswer = opponent
    ? room.roundAnswers.find((a) => a.participantId === opponent.id) || null
    : null;

  function copyInviteCode() {
    navigator.clipboard.writeText(`${window.location.origin}/pvp/${room!.roomCode}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleToggleOption(optId: string) {
    if (!room?.question || myAnswer || room.status !== "IN_PROGRESS") return;
    if (room.question.type === "MULTIPLE_SELECTION") {
      setSelectedIds((prev) =>
        prev.includes(optId) ? prev.filter((x) => x !== optId) : [...prev, optId],
      );
    } else {
      setSelectedIds([optId]);
    }
  }

  async function handleSubmitAnswer() {
    if (submitting || myAnswer) return;
    setSubmitting(true);
    await sendAction({ action: "answer", selectedOptionIds: selectedIds });
    setSubmitting(false);
  }

  async function handleLeave() {
    await sendAction({ action: "leave" });
    window.sessionStorage.removeItem(`dyna_pvp_pid_${normalizedCode}`);
    router.push("/pvp");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 space-y-5">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {opponent?.connectionStatus === "DISCONNECTED" && room.status !== "COMPLETED" && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-950">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            <strong>{opponent.displayName}</strong> disconnected. Holding match for 30s grace
            window...
          </span>
        </div>
      )}

      {room.status === "LOBBY" && (
        <Card>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge tone="amber">PvP Lobby</Badge>
              <h1 className="mt-2 text-2xl font-bold text-slate-950">{room.bankTitle}</h1>
              <p className="mt-1 text-sm text-slate-600">
                {room.config.questionCount} questions · {room.config.timeLimitSeconds}s per round
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Room Code
              </p>
              <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-widest text-slate-950">
                {room.roomCode}
              </p>
              <button
                type="button"
                onClick={copyInviteCode}
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied link" : "Copy invite link"}
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {[0, 1].map((slot) => {
              const p = room.participants[slot];
              return (
                <div
                  key={slot}
                  className={`flex items-center justify-between rounded-xl border p-4 ${
                    p ? "border-slate-200 bg-white" : "border-dashed border-slate-300 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {p ? p.displayName : "Waiting for Player 2..."}
                        {p && p.id === participantId ? " (You)" : ""}
                      </p>
                      <p className="text-xs text-slate-500">
                        {p ? (p.isHost ? "Host" : "Challenger") : "Share the room code"}
                      </p>
                    </div>
                  </div>
                  {p && (
                    <Badge tone={p.isReady ? "emerald" : "slate"}>
                      {p.isReady ? "Ready" : "Not Ready"}
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" onClick={handleLeave}>
              <LogOut className="h-4 w-4" />
              Leave Room
            </Button>
            {me && (
              <Button
                size="lg"
                variant={me.isReady ? "secondary" : "primary"}
                onClick={() => sendAction({ action: "ready" })}
              >
                <Swords className="h-4 w-4" />
                {me.isReady ? "Cancel Ready" : "Ready to Duel"}
              </Button>
            )}
          </div>
        </Card>
      )}

      {(room.status === "IN_PROGRESS" || room.status === "ROUND_FEEDBACK") && room.question && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {[me, opponent].map((p, idx) =>
              p ? (
                <Card key={p.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {p.id === participantId ? "You" : "Opponent"}
                      </p>
                      <p className="text-base font-bold text-slate-950">{p.displayName}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xl font-extrabold text-slate-950">{p.score}</p>
                      <p className="flex items-center justify-end gap-1 text-xs font-semibold text-amber-700">
                        <Flame className="h-3.5 w-3.5" />
                        {p.currentStreak}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 text-xs text-slate-600">
                    {room.roundAnswers.some((a) => a.participantId === p.id)
                      ? "Answered this round"
                      : idx === 0
                        ? "Choosing answer..."
                        : "Opponent thinking..."}
                  </div>
                </Card>
              ) : null,
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
            <span className="text-sm font-bold text-slate-900">
              Round {room.currentIndex + 1} of {room.totalQuestions}
            </span>
            <span
              className={`font-mono text-sm font-bold ${
                secondsLeft <= 5 ? "text-red-700" : "text-slate-800"
              }`}
            >
              {room.status === "IN_PROGRESS"
                ? `${secondsLeft}s remaining`
                : `Next round in ${secondsLeft}s`}
            </span>
          </div>

          {me && (
            <SuperpowerBar
              state={me.superpowerState || createInitialSuperpowerState()}
              disabled={room.status !== "IN_PROGRESS" || Boolean(myAnswer)}
              onActivate={(power: SuperpowerKey) => sendAction({ action: "superpower", power })}
            />
          )}

          <QuestionCard
            question={room.question}
            selectedIds={selectedIds}
            onToggleOption={handleToggleOption}
            onSubmit={handleSubmitAnswer}
            submitting={submitting}
            locked={room.status !== "IN_PROGRESS" || Boolean(myAnswer)}
            revealCorrectIds={room.reveal?.correctOptionIds ?? null}
          />

          {room.status === "IN_PROGRESS" && myAnswer && (
            <Card className="bg-slate-50 text-sm text-slate-700">
              Answer locked! Waiting for opponent or round timer...
            </Card>
          )}

          {room.status === "ROUND_FEEDBACK" && room.reveal && (
            <Card className="border-blue-200 bg-blue-50/50">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="text-base font-bold text-slate-950">Round Explanation</h3>
                  <p className="mt-1 text-sm text-slate-800">{room.reveal.explanation}</p>
                  <div className="mt-2.5 flex flex-wrap gap-3 font-mono text-xs text-slate-700">
                    {myAnswer && (
                      <span className="rounded bg-white px-2 py-1">
                        You: +{myAnswer.pointsAwarded} pts
                      </span>
                    )}
                    {oppAnswer && (
                      <span className="rounded bg-white px-2 py-1">
                        {opponent?.displayName}: +{oppAnswer.pointsAwarded} pts
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  onClick={() => sendAction({ action: "advance", markReady: true })}
                  disabled={Boolean(me?.advanceReady)}
                  className="shrink-0"
                >
                  {me?.advanceReady ? "Waiting..." : "Next Question"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          )}
        </>
      )}

      {(room.status === "COMPLETED" || room.status === "CANCELLED") && (
        <div className="space-y-6">
          <Card>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Badge tone={room.status === "COMPLETED" ? "emerald" : "red"}>
                  {room.status === "COMPLETED" ? "Match Complete" : "Match Cancelled"}
                </Badge>
                <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold text-slate-950">
                  <Trophy className="h-6 w-6 text-amber-600" />
                  {room.status === "CANCELLED"
                    ? "Lobby Closed"
                    : room.winnerParticipantId === null
                      ? "It's a Tie!"
                      : room.winnerParticipantId === participantId
                        ? "You Won the Duel!"
                        : `${
                            room.participants.find((p) => p.id === room.winnerParticipantId)
                              ?.displayName || "Opponent"
                          } Won`}
                </h1>
              </div>
              <Link
                href="/pvp"
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"
              >
                Play Another Duel
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {room.participants.map((p) => (
                <div
                  key={p.id}
                  className={`rounded-xl border p-4 ${
                    p.id === room.winnerParticipantId
                      ? "border-amber-400 bg-amber-50/50"
                      : "border-slate-200 bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-950">
                      {p.displayName} {p.id === participantId ? "(You)" : ""}
                    </span>
                    <span className="font-mono text-xl font-extrabold text-slate-950">
                      {p.score} pts
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">
                    {p.correctCount} correct · {p.incorrectCount} incorrect · Best streak{" "}
                    {p.highestStreak}
                    {p.xpEarned > 0 ? ` · +${p.xpEarned} XP` : ""}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          {room.reviewAnswers.length > 0 && (
            <Card>
              <h2 className="text-lg font-bold text-slate-950">Match Question Review</h2>
              <div className="mt-4 space-y-3">
                {room.reviewAnswers.map((r, i) => (
                  <div key={r.questionId || i} className="rounded-lg border border-slate-200 p-4 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {r.isCorrect ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-red-700" />
                        )}
                        <span className="font-semibold text-slate-900">{r.prompt}</span>
                      </div>
                      <span className="font-mono text-xs text-slate-700">+{r.pointsAwarded} pts</span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">{r.explanation}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
