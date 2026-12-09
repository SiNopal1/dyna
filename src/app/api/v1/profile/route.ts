import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { calculateLevelProgress } from "@/lib/game-engine/progression";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const pageSize = Math.min(30, Math.max(1, Number(searchParams.get("pageSize") || "10") || 10));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, total_xp, level, created_at")
    .eq("id", user.id)
    .single();

  if (!profile) {
    return NextResponse.json({ error: "Profile not found" }, { status: 404 });
  }

  const { data: sessions, count } = await supabase
    .from("game_sessions")
    .select(
      "id, bank_id, bank_title_snapshot, mode, status, total_score, correct_count, partial_count, incorrect_count, highest_streak, xp_earned, completed_at, started_at",
      { count: "exact" },
    )
    .eq("user_id", user.id)
    .eq("status", "COMPLETED")
    .order("completed_at", { ascending: false })
    .range(from, to);

  // Compute aggregate stats across completed sessions
  const { data: statsRows } = await supabase
    .from("game_sessions")
    .select("total_score, correct_count, partial_count, incorrect_count, highest_streak")
    .eq("user_id", user.id)
    .eq("status", "COMPLETED");

  const stats = (statsRows || []).reduce(
    (acc, r) => {
      acc.gamesPlayed += 1;
      acc.totalScore += r.total_score;
      acc.totalCorrect += r.correct_count;
      acc.totalAnswered += r.correct_count + r.partial_count + r.incorrect_count;
      acc.bestStreak = Math.max(acc.bestStreak, r.highest_streak);
      return acc;
    },
    { gamesPlayed: 0, totalScore: 0, totalCorrect: 0, totalAnswered: 0, bestStreak: 0 },
  );

  return NextResponse.json({
    profile: {
      id: profile.id,
      username: profile.username,
      createdAt: profile.created_at,
      ...calculateLevelProgress(profile.total_xp),
    },
    stats: {
      ...stats,
      accuracyPercent:
        stats.totalAnswered > 0 ? Math.round((stats.totalCorrect / stats.totalAnswered) * 100) : 0,
    },
    history: sessions || [],
    totalHistory: count || 0,
    page,
    pageSize,
  });
}
