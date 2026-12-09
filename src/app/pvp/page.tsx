"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, PlusCircle, Swords } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getOrCreateGuestToken, getSavedGuestName, saveGuestName } from "@/lib/guestToken";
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
          config: { questionCount, timeLimitSeconds, shuffle: true },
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
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6">
        <Badge tone="amber">
          <Swords className="h-3.5 w-3.5" aria-hidden="true" />
          Real-Time 2-Player Duel
        </Badge>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">PvP Arena</h1>
        <p className="mt-1 text-sm text-slate-600">
          Compete head-to-head on synchronized questions with independent superpowers and
          server-authoritative scoring.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {isGuest && (
        <Card className="mb-6 bg-slate-50">
          <label htmlFor="pvp-guest-name" className="block text-sm font-medium text-slate-800">
            Your Display Name (Guest)
          </label>
          <input
            id="pvp-guest-name"
            type="text"
            maxLength={28}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Enter your name for the match..."
            className="mt-1.5 min-h-11 w-full max-w-sm rounded-lg border border-slate-300 bg-white px-3 text-sm"
          />
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <div className="flex items-center gap-2 text-slate-950">
            <PlusCircle className="h-5 w-5 text-blue-700" aria-hidden="true" />
            <h2 className="text-lg font-bold">Create a Room</h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Pick a question bank and share the 6-character code with your opponent.
          </p>

          <form onSubmit={handleCreateRoom} className="mt-4 space-y-4">
            <div>
              <label htmlFor="pvp-bank" className="block text-sm font-medium text-slate-800">
                Question Bank
              </label>
              <select
                id="pvp-bank"
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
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
                <label htmlFor="pvp-qcount" className="block text-sm font-medium text-slate-800">
                  Questions
                </label>
                <input
                  id="pvp-qcount"
                  type="number"
                  min={1}
                  max={30}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Math.max(1, Math.min(30, Number(e.target.value) || 5)))}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="pvp-timer" className="block text-sm font-medium text-slate-800">
                  Round Timer
                </label>
                <select
                  id="pvp-timer"
                  value={timeLimitSeconds}
                  onChange={(e) => setTimeLimitSeconds(Number(e.target.value))}
                  className="mt-1 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value={15}>15 seconds</option>
                  <option value={20}>20 seconds</option>
                  <option value={30}>30 seconds</option>
                  <option value={45}>45 seconds</option>
                </select>
              </div>
            </div>

            <Button type="submit" disabled={creating || !selectedBankId} className="w-full">
              {creating ? "Creating Room..." : "Create PvP Room"}
            </Button>
          </form>
        </Card>

        <Card>
          <div className="flex items-center gap-2 text-slate-950">
            <LogIn className="h-5 w-5 text-emerald-700" aria-hidden="true" />
            <h2 className="text-lg font-bold">Join with Room Code</h2>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Have a 6-character invite code from a friend? Enter it below.
          </p>

          <form onSubmit={handleJoinRoom} className="mt-4 space-y-4">
            <div>
              <label htmlFor="room-code" className="block text-sm font-medium text-slate-800">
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
                placeholder="e.g., K9M4P2"
                className="mt-1 min-h-12 w-full rounded-lg border border-slate-300 px-3 font-mono text-lg font-bold tracking-widest uppercase"
              />
            </div>

            <Button type="submit" variant="secondary" disabled={joining} className="w-full">
              {joining ? "Joining..." : "Join Room"}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}

export default function PvpPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-slate-600">Loading...</div>}>
      <PvpHubContent />
    </Suspense>
  );
}
