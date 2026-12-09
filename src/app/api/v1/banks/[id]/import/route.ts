import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { validateQuestionImportJson } from "@/lib/game-engine/questionImportSchema";

const ImportBodySchema = z.object({
  rawJson: z.string().min(2, "JSON content is required"),
  previewOnly: z.boolean().default(true),
  skipDuplicates: z.boolean().default(true),
});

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
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const parsed = ImportBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid import request" },
      { status: 400 },
    );
  }

  const { data: existingRows } = await supabase
    .from("questions")
    .select("content_hash")
    .eq("bank_id", bankId);
  const existingHashes = new Set((existingRows || []).map((r) => r.content_hash));

  const validation = validateQuestionImportJson(parsed.data.rawJson, existingHashes);
  if (!validation.valid) {
    return NextResponse.json({ validation }, { status: 422 });
  }

  if (parsed.data.previewOnly) {
    return NextResponse.json({ validation }, { status: 200 });
  }

  const toInsert = parsed.data.skipDuplicates
    ? validation.questions.filter((q) => !q.isDuplicateInBank && !q.isDuplicateInFile)
    : validation.questions;

  if (toInsert.length === 0) {
    return NextResponse.json(
      {
        error: "All questions in this file were duplicates and skipped. Uncheck 'Skip duplicates' to force import.",
      },
      { status: 400 },
    );
  }

  const baseOrder = bank.question_count;
  const { data: insertedQuestions, error: insertErr } = await supabase
    .from("questions")
    .insert(
      toInsert.map((q, i) => ({
        bank_id: bankId,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
        correct_option_ids: q.correctOptionIds,
        explanation: q.explanation,
        difficulty: q.difficulty,
        content_hash: q.contentHash,
        order_index: baseOrder + i + 1,
      })),
    )
    .select("id");

  if (insertErr || !insertedQuestions) {
    return NextResponse.json(
      { error: insertErr?.message || "Failed to save imported questions" },
      { status: 500 },
    );
  }

  // Upsert all keywords & link question_tags
  const allKeywords = [...new Set(toInsert.flatMap((q) => q.keywords))];
  if (allKeywords.length > 0) {
    const { data: tags } = await supabase
      .from("tags")
      .upsert(
        allKeywords.map((slug) => ({ slug, display_name: slug })),
        { onConflict: "slug" },
      )
      .select("id, slug");

    if (tags && tags.length > 0) {
      const slugToId = new Map(tags.map((t) => [t.slug, t.id]));
      const tagRows: Array<{ question_id: string; tag_id: string }> = [];
      insertedQuestions.forEach((iq, idx) => {
        for (const kw of toInsert[idx].keywords) {
          const tid = slugToId.get(kw);
          if (tid) tagRows.push({ question_id: iq.id, tag_id: tid });
        }
      });
      if (tagRows.length > 0) {
        await supabase.from("question_tags").insert(tagRows);
      }
    }
  }

  // Merge bank-level keywords if provided
  if (validation.bankMeta && validation.bankMeta.keywords.length > 0) {
    const { data: bankTags } = await supabase
      .from("tags")
      .upsert(
        validation.bankMeta.keywords.map((slug) => ({ slug, display_name: slug })),
        { onConflict: "slug" },
      )
      .select("id");
    if (bankTags && bankTags.length > 0) {
      await supabase
        .from("question_bank_tags")
        .upsert(
          bankTags.map((t) => ({ bank_id: bankId, tag_id: t.id })),
          { onConflict: "bank_id,tag_id" },
        );
    }
  }

  return NextResponse.json({
    importedCount: insertedQuestions.length,
    skippedCount: validation.questions.length - toInsert.length,
  });
}
