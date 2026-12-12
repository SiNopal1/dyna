import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  computeFastHash,
  normalizePromptForHash,
} from "@/lib/game-engine/questionImportSchema";
import { QuestionPayloadSchema, validateQuestionDomain } from "@/lib/questionValidation";

const QuestionUpdateSchema = QuestionPayloadSchema;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; qid: string }> },
) {
  const { id: bankId, qid } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const { data: bank } = await supabase
    .from("question_banks")
    .select("owner_id")
    .eq("id", bankId)
    .single();
  if (!bank) return NextResponse.json({ error: "Bank not found" }, { status: 404 });
  if (bank.owner_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { data: question } = await supabase
    .from("questions")
    .select("id, type, prompt, options, correct_option_ids, explanation, difficulty")
    .eq("id", qid)
    .eq("bank_id", bankId)
    .single();

  if (!question) return NextResponse.json({ error: "Question not found" }, { status: 404 });

  return NextResponse.json({
    id: question.id,
    type: question.type,
    prompt: question.prompt,
    options: question.options,
    correctOptionIds: question.correct_option_ids,
    explanation: question.explanation,
    difficulty: question.difficulty,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; qid: string }> },
) {
  const { id: bankId, qid } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const { data: bank } = await supabase
    .from("question_banks")
    .select("owner_id")
    .eq("id", bankId)
    .single();
  if (!bank) return NextResponse.json({ error: "Bank not found" }, { status: 404 });
  if (bank.owner_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = QuestionUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 },
    );
  }
  const domainError = validateQuestionDomain(parsed.data);
  if (domainError) return NextResponse.json({ error: domainError }, { status: 400 });

  const { type, prompt, options, correctOptionIds, explanation, difficulty } = parsed.data;
  const contentHash = computeFastHash(normalizePromptForHash(type, prompt));

  const { error } = await supabase
    .from("questions")
    .update({
      type,
      prompt,
      options,
      correct_option_ids: [...new Set(correctOptionIds)],
      explanation,
      difficulty: difficulty ?? null,
      content_hash: contentHash,
      updated_at: new Date().toISOString(),
    })
    .eq("id", qid)
    .eq("bank_id", bankId);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; qid: string }> },
) {
  const { id: bankId, qid } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const { data: bank } = await supabase
    .from("question_banks")
    .select("owner_id")
    .eq("id", bankId)
    .single();
  if (!bank) return NextResponse.json({ error: "Bank not found" }, { status: 404 });
  if (bank.owner_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { error } = await supabase
    .from("questions")
    .delete()
    .eq("id", qid)
    .eq("bank_id", bankId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
