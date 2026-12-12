import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { shuffleQuestionOptions } from "@/lib/game-engine/shuffleOptions";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const guestToken = request.headers.get("x-guest-token");
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_session_state", {
    p_session_id: sessionId,
    p_guest_token: guestToken,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (data && typeof data === "object" && "question" in data && data.question) {
    const q = data.question as { id?: string; type?: string | null; options?: Array<{ id: string; text: string }> | null };
    const turnIdx =
      "currentIndex" in data && typeof data.currentIndex === "number" ? data.currentIndex : 0;
    return NextResponse.json({
      ...data,
      question: shuffleQuestionOptions(q, `${sessionId}:${turnIdx}:${q.id ?? ""}`),
    });
  }

  return NextResponse.json(data);
}
