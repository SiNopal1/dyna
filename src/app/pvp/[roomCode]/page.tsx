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
  Timer,
  Trophy,
  Users,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getOrCreateGuestToken, getSavedGuestName } from "@/lib/guestToken";
import type { SuperpowerKey, SuperpowerState } from "@/lib/game-engine/gameConfig";
import { createInitialSuperpowerState } from "@/lib/game-engine/superpowers";
import { PVP_MODES, type PvpModeKey } from "@/lib/game-engine/modes";
import { PvpModePanels, PvpRoundModeSummary } from "@/components/gameplay/PvpModePanels";
import { QuestionCard, type SanitizedQuestion } from "@/components/gameplay/QuestionCard";
import { SuperpowerBar } from "@/components/gameplay/SuperpowerBar";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { LatexText } from "@/components/ui/LatexText";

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
  status:
    | "LOBBY"
    | "BETTING"
    | "IN_PROGRESS"
    | "CHEST_PICK"
    | "ROUND_FEEDBACK"
    | "COMPLETED"
    | "CANCELLED";
  gameMode?: PvpModeKey;
  modeState?: unknown;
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
  const [shortAnswerValues, setShortAnswerValues] = useState<Record<string, string>>({});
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
        setShortAnswerValues({});
      }
    },
    [normalizedCode],
  );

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

  useEffect(() => {
    if (!room || !participantId) return;
    if (
      room.status !== "BETTING" &&
      room.status !== "IN_PROGRESS" &&
      room.status !== "CHEST_PICK" &&
      room.status !== "ROUND_FEEDBACK"
    ) {
      return;
    }

    const targetIso =
      room.status === "BETTING" || room.status === "IN_PROGRESS"
        ? room.roundEndsAt
        : room.feedbackEndsAt;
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
        <Card className="py-10 text-center">
          <p className="text-sm text-ink-secondary">{error || "Connecting to PvP room..."}</p>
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

  function handleShortAnswerChange(blankId: string, value: string) {
    if (!room?.question || myAnswer || room.status !== "IN_PROGRESS") return;
    setShortAnswerValues((prev) => ({ ...prev, [blankId]: value }));
  }

  async function handleSubmitAnswer() {
    if (submitting || myAnswer) return;
    setSubmitting(true);
    const payloadOptionIds =
      room?.question?.type === "SHORT_ANSWER"
        ? room.question.options.map((opt) => `${opt.id}:${(shortAnswerValues[opt.id] ?? "").trim()}`)
        : selectedIds;
    if (room?.question?.type === "SHORT_ANSWER") {
      setSelectedIds(payloadOptionIds);
    }
    await sendAction({ action: "answer", selectedOptionIds: payloadOptionIds });
    setSubmitting(false);
  }

  async function handleLeave() {
    await sendAction({ action: "leave" });
    window.sessionStorage.removeItem(`dyna_pvp_pid_${normalizedCode}`);
    router.push("/pvp");
  }

  const roundProgressPct = Math.round(
    ((room.currentIndex + 1) / Math.max(1, room.totalQuestions)) * 100,
  );
  const gameMode: PvpModeKey = room.gameMode || "CLASSIC";
  const pvpModeMeta = PVP_MODES.find((m) => m.key === gameMode);

  const isActiveMatch =
    room.status === "BETTING" ||
    room.status === "IN_PROGRESS" ||
    room.status === "CHEST_PICK" ||
    room.status === "ROUND_FEEDBACK";

  if (isActiveMatch) {
    return (
      <div className="fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden bg-canvas pb-[env(safe-area-inset-bottom)]">
        <header className="shrink-0 border-b border-line bg-surface">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-1.5 sm:gap-3 sm:px-5 sm:py-2">
            <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={handleLeave}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-line-strong bg-subtle text-ink-secondary transition-colors hover:text-ink active:scale-[0.98]"
                title="Leave PvP match"
                aria-label="Leave PvP match"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <p className="truncate text-xs font-medium text-ink-muted">{room.bankTitle}</p>
                  {pvpModeMeta && (
                    <span className="hidden shrink-0 sm:inline-flex">
                      <Badge tone="blue">{pvpModeMeta.name}</Badge>
                    </span>
                  )}
                </div>
                <p className="font-display text-sm font-bold text-ink">
                  Round{" "}
                  <span className="font-mono text-brand dark:text-[#93bce8]">
                    {room.currentIndex + 1}
                  </span>{" "}
                  <span className="font-sans text-xs font-normal text-ink-muted">
                    / {room.totalQuestions}
                  </span>
                </p>
              </div>
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-bold tabular-nums sm:text-sm ${
                secondsLeft <= 5
                  ? "border-[#b91c1c] bg-[#fef2f2] text-[#b91c1c] dark:border-[#991b1b] dark:bg-[#2d1215] dark:text-[#fca5a5]"
                  : "border-line bg-subtle text-ink"
              }`}
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              {room.status === "BETTING"
                ? `Bet: ${secondsLeft}s`
                : room.status === "CHEST_PICK"
                  ? `Pick: ${secondsLeft}s`
                  : room.status === "IN_PROGRESS"
                    ? `${secondsLeft}s`
                    : `Next: ${secondsLeft}s`}
            </span>
          </div>
          <div className="h-1 w-full bg-subtle">
            <div
              className="h-full bg-signal transition-all duration-300"
              style={{ width: `${roundProgressPct}%` }}
            />
          </div>
        </header>

        <main className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-2.5 overflow-y-auto overflow-x-hidden overscroll-contain px-3 py-3 sm:gap-3 sm:px-5 sm:py-4">
          {error && (
            <div
              role="alert"
              className="shrink-0 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-1.5 text-xs text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
            >
              {error}
            </div>
          )}

          {opponent?.connectionStatus === "DISCONNECTED" && (
            <div className="flex shrink-0 items-center gap-2 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-3 py-1.5 text-xs text-[#92400e] dark:border-[#78350f] dark:bg-[#2b200c] dark:text-[#fbbf24]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>
                <strong>{opponent.displayName}</strong> disconnected. Holding match for 30s grace
                window...
              </span>
            </div>
          )}

          <div className="my-auto grid w-full shrink-0 grid-cols-1 gap-2.5 pb-4 sm:gap-3 sm:pb-0 lg:grid-cols-[minmax(240px,290px)_minmax(0,1fr)] lg:items-center">
            <aside className="flex min-w-0 flex-col gap-2.5 sm:gap-3">
              <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
                {[me, opponent].map((p, idx) =>
                  p ? (
                    <div
                      key={p.id}
                      className={`min-w-0 rounded-xl border p-2.5 sm:p-3 ${
                        p.id === participantId
                          ? "border-brand/40 bg-brand-soft/60"
                          : "border-line bg-surface"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-ink-muted">
                            {p.id === participantId ? "You" : "Opponent"}
                          </p>
                          <p className="truncate font-display text-sm font-bold text-ink sm:text-base">
                            {p.displayName}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="font-mono text-xl font-bold text-ink tabular-nums">
                            {p.score}
                          </p>
                          <p className="inline-flex items-center justify-end gap-1 font-mono text-[11px] font-bold text-signal">
                            <Flame className="h-3 w-3" aria-hidden="true" />
                            {p.currentStreak}
                          </p>
                        </div>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            room.roundAnswers.some((a) => a.participantId === p.id)
                              ? "bg-[#15803d]"
                              : "bg-signal"
                          }`}
                          aria-hidden="true"
                        />
                        {room.status === "BETTING"
                          ? "Betting phase..."
                          : room.status === "CHEST_PICK"
                            ? "Heist bonus..."
                            : room.roundAnswers.some((a) => a.participantId === p.id)
                              ? "Answered"
                              : idx === 0
                                ? "Choosing..."
                                : "Thinking..."}
                      </div>
                    </div>
                  ) : null,
                )}
              </div>

              {(room.status === "IN_PROGRESS" || room.status === "ROUND_FEEDBACK") && me && (
                <>
                  <div className="hidden lg:block">
                    <SuperpowerBar
                      state={me.superpowerState || createInitialSuperpowerState()}
                      disabled={room.status !== "IN_PROGRESS" || Boolean(myAnswer)}
                      compact
                      orientation="vertical"
                      onActivate={(power: SuperpowerKey) =>
                        sendAction({ action: "superpower", power })
                      }
                    />
                  </div>
                  <div className="lg:hidden">
                    <SuperpowerBar
                      state={me.superpowerState || createInitialSuperpowerState()}
                      disabled={room.status !== "IN_PROGRESS" || Boolean(myAnswer)}
                      compact
                      orientation="horizontal"
                      onActivate={(power: SuperpowerKey) =>
                        sendAction({ action: "superpower", power })
                      }
                    />
                  </div>
                </>
              )}
            </aside>

            <section className="flex min-w-0 flex-col gap-2.5 sm:gap-3">
              {(room.status === "BETTING" || room.status === "CHEST_PICK") && (
                <PvpModePanels
                  gameMode={gameMode}
                  status={room.status}
                  modeState={room.modeState}
                  participantId={participantId}
                  participants={room.participants}
                  secondsLeft={secondsLeft}
                  currentIndex={room.currentIndex}
                  totalQuestions={room.totalQuestions}
                  onPlaceBet={async (wager) => {
                    await sendAction({ action: "place_bet", wager });
                  }}
                  onPickChest={async (chestIndex) => {
                    await sendAction({ action: "pick_chest", chestIndex });
                  }}
                />
              )}

              {(room.status === "IN_PROGRESS" || room.status === "ROUND_FEEDBACK") &&
                room.question && (
                  <>
                    <QuestionCard
                      question={room.question}
                      selectedIds={selectedIds}
                      onToggleOption={handleToggleOption}
                      shortAnswerValues={shortAnswerValues}
                      onShortAnswerChange={handleShortAnswerChange}
                      onSubmit={handleSubmitAnswer}
                      submitting={submitting}
                      locked={room.status !== "IN_PROGRESS" || Boolean(myAnswer)}
                      revealCorrectIds={room.reveal?.correctOptionIds ?? null}
                      compact
                    />

                    {room.status === "IN_PROGRESS" && myAnswer && (
                      <Card className="shrink-0 bg-subtle/60 p-3 text-xs font-medium text-ink-secondary sm:p-3 sm:text-sm">
                        Answer locked! Waiting for opponent or round timer...
                      </Card>
                    )}

                    {room.status === "ROUND_FEEDBACK" && room.reveal && (
                      <Card className="shrink-0 border-brand/40 bg-brand-soft/60 p-3 sm:p-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-base font-bold text-ink">
                                Round Explanation
                              </h3>
                              {myAnswer && (
                                <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-ink tabular-nums">
                                  You: +{myAnswer.pointsAwarded} pts
                                </span>
                              )}
                              {oppAnswer && (
                                <span className="rounded border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary tabular-nums">
                                  {opponent?.displayName}: +{oppAnswer.pointsAwarded} pts
                                </span>
                              )}
                            </div>
                            <p className="mt-1 break-words text-xs leading-relaxed text-ink-secondary sm:text-sm">
                              <LatexText text={room.reveal.explanation} />
                            </p>
                            <PvpRoundModeSummary
                              gameMode={gameMode}
                              modeState={room.modeState}
                              participants={room.participants}
                            />
                          </div>
                          <Button
                            onClick={() => sendAction({ action: "advance", markReady: true })}
                            disabled={Boolean(me?.advanceReady)}
                            size="md"
                            className="min-h-11 w-full shrink-0 sm:w-auto"
                          >
                            {me?.advanceReady ? "Waiting..." : "Next Question"}
                            <ArrowRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </Card>
                    )}
                  </>
                )}
            </section>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 space-y-5">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
        >
          {error}
        </div>
      )}

      {opponent?.connectionStatus === "DISCONNECTED" && room.status !== "COMPLETED" && (
        <div className="flex items-center gap-2.5 rounded-lg border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-sm text-[#92400e] dark:border-[#78350f] dark:bg-[#2b200c] dark:text-[#fbbf24]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>{opponent.displayName}</strong> disconnected. Holding match for 30s grace
            window...
          </span>
        </div>
      )}

      {room.status === "LOBBY" && (
        <Card className="shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="signal">
                  <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                  PvP Lobby
                </Badge>
                {pvpModeMeta && <Badge tone="blue">{pvpModeMeta.name}</Badge>}
              </div>
              <h1 className="mt-2.5 font-display text-2xl font-bold text-ink sm:text-3xl">
                {room.bankTitle}
              </h1>
              <p className="mt-1 text-sm text-ink-secondary">
                {room.config.questionCount} questions · {room.config.timeLimitSeconds}s per round
              </p>
            </div>
            <div className="rounded-xl border border-line-strong bg-subtle px-5 py-3.5 text-center">
              <p className="text-xs font-semibold text-ink-muted">Room Code</p>
              <p className="mt-0.5 font-mono text-2xl font-bold tracking-[0.2em] text-ink">
                {room.roomCode}
              </p>
              <button
                type="button"
                onClick={copyInviteCode}
                className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline dark:text-[#93bce8]"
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
                    p
                      ? "border-line bg-subtle/50"
                      : "border-dashed border-line-strong bg-subtle/20"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-ink">
                        {p ? p.displayName : "Waiting for Player 2..."}
                        {p && p.id === participantId ? " (You)" : ""}
                      </p>
                      <p className="text-xs text-ink-muted">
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

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <Button variant="outline" onClick={handleLeave}>
              <LogOut className="h-4 w-4" />
              Leave Room
            </Button>
            {me && (
              <Button
                size="lg"
                variant={me.isReady ? "secondary" : "signal"}
                onClick={() => sendAction({ action: "ready" })}
              >
                <Swords className="h-4 w-4" />
                {me.isReady ? "Cancel Ready" : "Ready to Duel"}
              </Button>
            )}
          </div>
        </Card>
      )}

      {(room.status === "COMPLETED" || room.status === "CANCELLED") && (
        <div className="space-y-6">
          <Card className="shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Badge tone={room.status === "COMPLETED" ? "emerald" : "red"}>
                  {room.status === "COMPLETED" ? "Match Complete" : "Match Cancelled"}
                </Badge>
                <h1 className="mt-2.5 flex items-center gap-2.5 font-display text-2xl font-bold text-ink sm:text-3xl">
                  <Trophy className="h-7 w-7 text-signal" aria-hidden="true" />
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
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-signal px-5 text-sm font-semibold text-white transition-colors hover:bg-[#a6360a]"
              >
                Play Another Duel
              </Link>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {room.participants.map((p) => {
                const isWinner = p.id === room.winnerParticipantId;
                return (
                  <div
                    key={p.id}
                    className={`rounded-xl border p-4 ${
                      isWinner
                        ? "border-signal bg-signal-soft"
                        : "border-line bg-subtle/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-ink">
                        {p.displayName} {p.id === participantId ? "(You)" : ""}
                      </span>
                      <span className="font-mono text-2xl font-bold text-ink tabular-nums">
                        {p.score} pts
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-ink-secondary tabular-nums">
                      {p.correctCount} correct · {p.incorrectCount} incorrect · Best streak{" "}
                      {p.highestStreak}
                      {p.xpEarned > 0 ? ` · +${p.xpEarned} XP` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          {room.reviewAnswers.length > 0 && (
            <Card>
              <h2 className="font-display text-lg font-bold text-ink">Match Question Review</h2>
              <div className="mt-4 space-y-3">
                {room.reviewAnswers.map((r, i) => (
                  <div
                    key={r.questionId || i}
                    className="rounded-lg border border-line bg-subtle/40 p-4 text-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        {r.isCorrect ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803d] dark:text-[#4ade80]" />
                        ) : (
                          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#b91c1c] dark:text-[#fca5a5]" />
                        )}
                        <span className="font-semibold text-ink">
                          <LatexText text={r.prompt} />
                        </span>
                      </div>
                      <span className="shrink-0 rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-xs font-semibold text-ink-secondary tabular-nums">
                        +{r.pointsAwarded} pts
                      </span>
                    </div>
                    <p className="mt-2 pl-6.5 text-xs leading-relaxed text-ink-secondary">
                      <LatexText text={r.explanation} />
                    </p>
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
