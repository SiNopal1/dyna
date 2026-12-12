import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { shuffleQuestionOptions } from "@/lib/game-engine/shuffleOptions";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ roomCode: string }> },
) {
  const { roomCode } = await params;
  const { searchParams } = new URL(request.url);
  const participantId = searchParams.get("participantId");
  const guestToken = request.headers.get("x-guest-token");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("pvp_get_room_state", {
    p_room_code: roomCode,
    p_participant_id: participantId || null,
    p_guest_token: guestToken || null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!data) {
    return NextResponse.json({ error: "PvP room not found" }, { status: 404 });
  }

  if (typeof data === "object" && "question" in data && data.question) {
    const q = data.question as { id?: string; type?: string | null; options?: Array<{ id: string; text: string }> | null };
    return NextResponse.json({
      ...data,
      question: shuffleQuestionOptions(q, `${roomCode.toUpperCase()}:${q.id ?? ""}`),
    });
  }

  return NextResponse.json(data);
}
