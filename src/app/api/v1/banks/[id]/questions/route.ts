import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  computeFastHash,
  normalizeKeyword,
  normalizePromptForHash,
} from "@/lib/game-engine/questionImportSchema";
import { QuestionPayloadSchema, validateQuestionDomain } from "@/lib/questionValidation";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: bankId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const { data: bank } = await supabase
    .from("question_banks")
    .select("id, owner_id, question_count")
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

  const parsed = QuestionPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid question payload" },
      { status: 400 },
    );
  }
  const domainError = validateQuestionDomain(parsed.data);
  if (domainError) return NextResponse.json({ error: domainError }, { status: 400 });

  const { type, prompt, options, correctOptionIds, explanation, difficulty, keywords } = parsed.data;
  const contentHash = computeFastHash(normalizePromptForHash(type, prompt));

  const { data: question, error } = await supabase
    .from("questions")
    .insert({
      bank_id: bankId,
      type,
      prompt,
      options,
      correct_option_ids: [...new Set(correctOptionIds)],
      explanation,
      difficulty: difficulty ?? null,
      content_hash: contentHash,
      order_index: bank.question_count + 1,
    })
    .select("id")
    .single();

  if (error || !question) {
    return NextResponse.json({ error: error?.message || "Failed to create question" }, { status: 500 });
  }

  const cleanKeywords = [...new Set(keywords.map(normalizeKeyword).filter(Boolean))];
  if (cleanKeywords.length > 0) {
    const { data: tags } = await supabase
      .from("tags")
      .upsert(
        cleanKeywords.map((slug) => ({ slug, display_name: slug })),
        { onConflict: "slug" },
      )
      .select("id");
    if (tags && tags.length > 0) {
      await supabase
        .from("question_tags")
        .insert(tags.map((t) => ({ question_id: question.id, tag_id: t.id })));
    }
  }

  return NextResponse.json({ id: question.id }, { status: 201 });
}
