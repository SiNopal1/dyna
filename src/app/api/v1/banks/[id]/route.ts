import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { normalizeKeyword } from "@/lib/game-engine/questionImportSchema";

const UpdateBankSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  visibility: z.enum(["PRIVATE", "PUBLIC", "UNLISTED"]).optional(),
  keywords: z.array(z.string().trim().min(1).max(50)).max(15).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { data: bank, error } = await supabase
    .from("question_banks")
    .select(
      "id, owner_id, title, description, visibility, share_code, question_count, created_at, updated_at, question_bank_tags(tags(slug, display_name))",
    )
    .eq("id", id)
    .single();

  if (error || !bank) {
    return NextResponse.json({ error: "Question bank not found" }, { status: 404 });
  }
  if (bank.owner_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || "12") || 12));
  const q = (searchParams.get("q") || "").trim();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let qQuery = supabase
    .from("questions")
    .select(
      "id, type, prompt, options, correct_option_ids, explanation, difficulty, order_index, created_at, question_tags(tags(slug, display_name))",
      { count: "exact" },
    )
    .eq("bank_id", id);

  if (q) {
    const safeQ = q.replace(/[%_,()]/g, " ").trim();
    if (safeQ) qQuery = qQuery.ilike("prompt", `%${safeQ}%`);
  }

  const { data: questions, count: totalQuestions } = await qQuery
    .order("order_index", { ascending: true })
    .order("created_at", { ascending: true })
    .range(from, to);

  const bankTags = (
    (bank.question_bank_tags as unknown as Array<{
      tags: { slug: string; display_name: string } | { slug: string; display_name: string }[] | null;
    }>) || []
  )
    .flatMap((tl) => (Array.isArray(tl.tags) ? tl.tags : tl.tags ? [tl.tags] : []))
    .map((t) => ({ slug: t.slug, displayName: t.display_name }));

  const normalizedQuestions = (questions || []).map((row: Record<string, unknown>) => {
    const qt =
      (row.question_tags as Array<{
        tags: { slug: string; display_name: string } | { slug: string; display_name: string }[] | null;
      }>) || [];
    return {
      id: row.id,
      type: row.type,
      prompt: row.prompt,
      options: row.options,
      correctOptionIds: row.correct_option_ids,
      explanation: row.explanation,
      difficulty: row.difficulty,
      keywords: qt
        .flatMap((x) => (Array.isArray(x.tags) ? x.tags : x.tags ? [x.tags] : []))
        .map((t) => t.display_name),
    };
  });

  return NextResponse.json({
    bank: {
      id: bank.id,
      title: bank.title,
      description: bank.description,
      visibility: bank.visibility,
      shareCode: bank.share_code,
      questionCount: bank.question_count,
      tags: bankTags,
      createdAt: bank.created_at,
      updatedAt: bank.updated_at,
    },
    questions: normalizedQuestions,
    totalQuestions: totalQuestions || 0,
    page,
    pageSize,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = UpdateBankSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 },
    );
  }

  const { data: existing } = await supabase
    .from("question_banks")
    .select("id, owner_id")
    .eq("id", id)
    .single();
  if (!existing) return NextResponse.json({ error: "Bank not found" }, { status: 404 });
  if (existing.owner_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const updateFields: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (parsed.data.title !== undefined) updateFields.title = parsed.data.title;
  if (parsed.data.description !== undefined) updateFields.description = parsed.data.description;
  if (parsed.data.visibility !== undefined) updateFields.visibility = parsed.data.visibility;

  const { error: updateErr } = await supabase
    .from("question_banks")
    .update(updateFields)
    .eq("id", id);
  if (updateErr) return NextResponse.json({ error: updateErr.message }, { status: 500 });

  if (parsed.data.keywords !== undefined) {
    await supabase.from("question_bank_tags").delete().eq("bank_id", id);
    const cleanKeywords = [...new Set(parsed.data.keywords.map(normalizeKeyword).filter(Boolean))];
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
          .from("question_bank_tags")
          .insert(tags.map((t) => ({ bank_id: id, tag_id: t.id })));
      }
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const { data: existing } = await supabase
    .from("question_banks")
    .select("id, owner_id")
    .eq("id", id)
    .single();
  if (!existing) return NextResponse.json({ error: "Bank not found" }, { status: 404 });
  if (existing.owner_id !== user.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { error } = await supabase.from("question_banks").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
