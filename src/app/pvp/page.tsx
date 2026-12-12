"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, PlusCircle, Swords, User } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getOrCreateGuestToken, getSavedGuestName, saveGuestName } from "@/lib/guestToken";
import { PVP_MODES, type PvpModeKey } from "@/lib/game-engine/modes";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

interface BankOption {
  id: string;
  title: string;
  questionCount: number;
}

function PvpHubContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preBankId = searchParams.get("bankId") || "";
  const preShareCode = searchParams.get("code") || "";

  const [banks, setBanks] = useState<BankOption[]>([]);
  const [selectedBankId, setSelectedBankId] = useState(preBankId);
  const [questionCount, setQuestionCount] = useState(5);
  const [timeLimitSeconds, setTimeLimitSeconds] = useState(30);
  const [gameMode, setGameMode] = useState<PvpModeKey>("CLASSIC");
  const [roomCodeInput, setRoomCodeInput] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [isGuest, setIsGuest] = useState(true);
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(getSavedGuestName());
    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setIsGuest(!user);

      const pubRes = await fetch("/api/v1/banks?scope=public&page=1&pageSize=30");
      const pubJson = pubRes.ok ? await pubRes.json() : { items: [] };
      const list: BankOption[] = (pubJson.items || []).map(
        (b: { id: string; title: string; questionCount: number }) => ({
          id: b.id,
          title: b.title,
          questionCount: b.questionCount,
        }),
      );

      if (user) {
        const mineRes = await fetch("/api/v1/banks?scope=mine&page=1&pageSize=30");
        if (mineRes.ok) {
          const mineJson = await mineRes.json();
          for (const b of mineJson.items || []) {
            if (b.questionCount > 0 && !list.some((x) => x.id === b.id)) {
              list.unshift({ id: b.id, title: `${b.title} (Mine)`, questionCount: b.questionCount });
            }
          }
        }
      }

      if (preShareCode && preBankId && !list.some((x) => x.id === preBankId)) {
        const { data: shared } = await supabase.rpc("get_bank_by_share_code", {
          p_share_code: preShareCode,
        });
        if (shared) {
          list.unshift({
            id: shared.id,
            title: `${shared.title} (Shared)`,
            questionCount: shared.questionCount,
          });
        }
      }

      setBanks(list);
      if (preBankId) {
        setSelectedBankId(preBankId);
      } else if (list.length > 0) {
        setSelectedBankId(list[0].id);
      }
    }
    load();
  }, [preBankId, preShareCode]);

  async function handleCreateRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const guestToken = isGuest ? getOrCreateGuestToken() : null;
      if (isGuest && displayName.trim()) saveGuestName(displayName);

      const res = await fetch("/api/v1/pvp/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankId: selectedBankId || null,
          shareCode: preShareCode || null,
          guestToken,
          displayName: isGuest ? displayName || "Player 1" : null,
          config: { questionCount, timeLimitSeconds, shuffle: true, gameMode },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to create PvP room");
        return;
      }
      window.sessionStorage.setItem(`dyna_pvp_pid_${json.roomCode}`, json.participantId);
      router.push(`/pvp/${json.roomCode}`);
    } catch {
      setError("Network error while creating PvP room.");
    } finally {
      setCreating(false);
    }
  }

  async function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setJoining(true);
    try {
      const code = roomCodeInput.trim().toUpperCase();
      const guestToken = isGuest ? getOrCreateGuestToken() : null;
      if (isGuest && displayName.trim()) saveGuestName(displayName);

      const res = await fetch("/api/v1/pvp/rooms/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomCode: code,
          guestToken,
          displayName: isGuest ? displayName || "Player 2" : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not join room");
        return;
      }
      window.sessionStorage.setItem(`dyna_pvp_pid_${json.roomCode}`, json.participantId);
      router.push(`/pvp/${json.roomCode}`);
    } catch {
      setError("Network error while joining room.");
    } finally {
      setJoining(false);
    }
  }

  return (
    <div>
      {/* Bold Full-Bleed Chess Clock Duel Banner */}
      <section className="relative w-full overflow-hidden border-b border-line bg-[#14171a]">
        <img
          src="/images/pvp-arena-duel.jpg"
          alt="Analog wooden chess clock flanked symmetrically by flashcards and notebooks on a sunlit oak study desk"
          width={1344}
          height={756}
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0f1215]/90 via-[#0f1215]/70 to-[#0f1215]/30"
        />

        <div className="relative mx-auto flex min-h-[240px] max-w-4xl flex-col justify-end px-4 py-12 sm:min-h-[280px] sm:px-6">
          <div className="flex items-center gap-2 text-[#cae6dc]">
            <Swords className="h-5 w-5" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold">2-Player Real-Time Duel</span>
          </div>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            PvP Arena
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#b6bac2]">
            Compete head-to-head on synchronized questions with independent superpowers and
            server-authoritative scoring.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {error && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
          >
            {error}
          </div>
        )}

        {isGuest && (
          <Card className="mb-6 bg-subtle/50">
            <label
              htmlFor="pvp-guest-name"
              className="flex items-center gap-1.5 text-sm font-semibold text-ink"
            >
              <User className="h-4 w-4 text-brand dark:text-[#93bce8]" aria-hidden="true" />
              Your Display Name (Guest)
            </label>
            <input
              id="pvp-guest-name"
              type="text"
              maxLength={28}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your display name"
              className="dyna-input mt-2 min-h-11 max-w-sm px-3.5"
            />
          </Card>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <PlusCircle className="h-5 w-5 text-signal" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">Create a Room</h2>
                  <p className="text-xs text-ink-muted">Host a duel and share the 6-char code</p>
                </div>
              </div>

              <form onSubmit={handleCreateRoom} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="pvp-bank" className="block text-sm font-semibold text-ink">
                    Question Bank
                  </label>
                  <select
                    id="pvp-bank"
                    value={selectedBankId}
                    onChange={(e) => setSelectedBankId(e.target.value)}
                    className="dyna-input mt-1.5 min-h-11 px-3"
                  >
                    {banks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title} ({b.questionCount}q)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pvp-qcount" className="block text-sm font-semibold text-ink">
                      Questions
                    </label>
                    <input
                      id="pvp-qcount"
                      type="number"
                      min={1}
                      max={30}
                      value={questionCount}
                      onChange={(e) =>
                        setQuestionCount(Math.max(1, Math.min(30, Number(e.target.value) || 5)))
                      }
                      className="dyna-input mt-1.5 min-h-11 px-3 font-mono font-semibold"
                    />
                  </div>
                  <div>
                    <label htmlFor="pvp-timer" className="block text-sm font-semibold text-ink">
                      Round Timer
                    </label>
                    <select
                      id="pvp-timer"
                      value={timeLimitSeconds}
                      onChange={(e) => setTimeLimitSeconds(Number(e.target.value))}
                      className="dyna-input mt-1.5 min-h-11 px-3"
                    >
                      <option value={15}>15 seconds</option>
                      <option value={20}>20 seconds</option>
                      <option value={30}>30 seconds</option>
                      <option value={45}>45 seconds</option>
                    </select>
                  </div>
                </div>

                <div>
                  <span className="block text-sm font-semibold text-ink">PvP Mode</span>
                  <div className="mt-1.5 space-y-2">
                    {PVP_MODES.map((m) => {
                      const active = gameMode === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setGameMode(m.key)}
                          className={`flex min-h-12 w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors active:scale-[0.99] ${
                            active
                              ? "border-signal bg-signal-soft text-ink ring-1 ring-signal"
                              : "border-line-strong bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-ink">{m.name}</p>
                            <p className="truncate text-xs text-ink-muted">{m.tagline}</p>
                          </div>
                          <Badge tone={active ? "signal" : "slate"} className="shrink-0">
                            {m.badge}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="signal"
                  disabled={creating || !selectedBankId}
                  className="w-full"
                >
                  {creating ? "Creating Room..." : "Create PvP Room"}
                </Button>
              </form>
            </div>
          </Card>

          <Card className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5">
                <LogIn className="h-5 w-5 text-brand dark:text-[#93bce8]" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-lg font-bold text-ink">Join with Room Code</h2>
                  <p className="text-xs text-ink-muted">Enter a 6-character invite code</p>
                </div>
              </div>

              <form onSubmit={handleJoinRoom} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="room-code" className="block text-sm font-semibold text-ink">
                    Room Code
                  </label>
                  <input
                    id="room-code"
                    type="text"
                    required
                    minLength={4}
                    maxLength={8}
                    value={roomCodeInput}
                    onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                    placeholder="ROOM CODE"
                    className="dyna-input mt-1.5 min-h-13 px-4 text-center font-mono text-2xl font-bold tracking-[0.2em] uppercase"
                  />
                </div>

                <div>
                  <span className="block text-sm font-semibold text-ink">PvP Mode</span>
                  <div className="mt-1.5 space-y-2">
                    {PVP_MODES.map((m) => {
                      const active = gameMode === m.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setGameMode(m.key)}
                          className={`flex min-h-12 w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors active:scale-[0.99] ${
                            active
                              ? "border-signal bg-signal-soft text-ink ring-1 ring-signal"
                              : "border-line-strong bg-surface text-ink-secondary hover:bg-subtle hover:text-ink"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-display text-sm font-bold text-ink">{m.name}</p>
                            <p className="truncate text-xs text-ink-muted">{m.tagline}</p>
                          </div>
                          <Badge tone={active ? "signal" : "slate"} className="shrink-0">
                            {m.badge}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Button type="submit" variant="primary" disabled={joining} className="w-full">
                  {joining ? "Joining..." : "Join Room"}
                </Button>
              </form>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function PvpPage() {
  return (
    <Suspense
      fallback={
        <div className="p-10 text-center text-sm text-ink-secondary">Loading PvP Arena...</div>
      }
    >
      <PvpHubContent />
    </Suspense>
  );
}
