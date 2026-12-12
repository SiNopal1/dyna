import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { shuffleQuestionOptions } from "@/lib/game-engine/shuffleOptions";

const AnswerSchema = z.object({
  questionId: z.string().uuid(),
  selectedOptionIds: z.array(z.string().trim()).default([]),
  guestToken: z.string().trim().optional().nullable(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const supabase = await createClient();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = AnswerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid answer submission" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("submit_session_answer", {
    p_session_id: sessionId,
    p_question_id: parsed.data.questionId,
    p_selected_option_ids: parsed.data.selectedOptionIds,
    p_guest_token: parsed.data.guestToken ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (data && typeof data === "object" && "nextQuestion" in data && data.nextQuestion) {
    const nq = data.nextQuestion as { id?: string; type?: string | null; options?: Array<{ id: string; text: string }> | null };
    const turnIdx =
      "currentIndex" in data && typeof data.currentIndex === "number" ? data.currentIndex : 0;
    return NextResponse.json({
      ...data,
      nextQuestion: shuffleQuestionOptions(nq, `${sessionId}:${turnIdx}:${nq.id ?? ""}`),
    });
  }

  return NextResponse.json(data);
}
