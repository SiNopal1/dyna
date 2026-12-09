import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { normalizeKeyword } from "@/lib/game-engine/questionImportSchema";

const CreateBankSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(140),
  description: z.string().trim().max(1000).optional().nullable(),
  visibility: z.enum(["PRIVATE", "PUBLIC", "UNLISTED"]).default("PRIVATE"),
  keywords: z.array(z.string().trim().min(1).max(50)).max(15).default([]),
});

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope") === "mine" ? "mine" : "public";
  const q = (searchParams.get("q") || "").trim();
  const tag = normalizeKeyword(searchParams.get("tag") || "");
  const page = Math.max(1, Number(searchParams.get("page") || "1") || 1);
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize") || "9") || 9));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (scope === "mine" && !user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let tagFilteredIds: string[] | null = null;
  if (tag) {
    const { data: tagRow } = await supabase.from("tags").select("id").eq("slug", tag).maybeSingle();
    if (!tagRow) {
      return NextResponse.json({ items: [], total: 0, page, pageSize, availableTags: [] });
    }
    const { data: links } = await supabase
      .from("question_bank_tags")
      .select("bank_id")
      .eq("tag_id", tagRow.id);
    tagFilteredIds = (links || []).map((l) => l.bank_id);
    if (tagFilteredIds.length === 0) {
      return NextResponse.json({ items: [], total: 0, page, pageSize, availableTags: [] });
    }
  }

  let query = supabase
    .from("question_banks")
    .select(
      "id, owner_id, title, description, visibility, share_code, question_count, author_label, created_at, updated_at, profiles(username), question_bank_tags(tags(slug, display_name))",
      { count: "exact" },
    );

  if (scope === "mine" && user) {
    query = query.eq("owner_id", user.id);
  } else {
    query = query.eq("visibility", "PUBLIC").gt("question_count", 0);
  }

  if (q) {
    const safeQ = q.replace(/[%_,()]/g, " ").trim();
    if (safeQ) {
      query = query.or(`title.ilike.%${safeQ}%,description.ilike.%${safeQ}%`);
    }
  }

  if (tagFilteredIds) {
    query = query.in("id", tagFilteredIds);
  }

  const { data: rows, count, error } = await query
    .order("updated_at", { ascending: false })
    .range(from, to);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Fetch available tags for filtering
  const { data: tagList } = await supabase
    .from("tags")
    .select("slug, display_name")
    .order("display_name", { ascending: true })
    .limit(40);

  const items = (rows || []).map((row: Record<string, unknown>) => {
    const prof = row.profiles as { username?: string } | null;
    const tagLinks = (row.question_bank_tags as Array<{ tags: { slug: string; displayName?: string; display_name?: string } | null }> | null) || [];
    return {
      id: row.id,
      ownerId: row.owner_id,
      title: row.title,
      description: row.description,
      visibility: row.visibility,
      shareCode: row.share_code,
      questionCount: row.question_count,
      authorLabel: prof?.username || (row.author_label as string | null) || "Dyna",
      tags: tagLinks
        .map((tl) => tl.tags)
        .filter(Boolean)
        .map((t) => ({ slug: t!.slug, displayName: t!.display_name || t!.slug })),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });

  return NextResponse.json({
    items,
    total: count || 0,
    page,
    pageSize,
    availableTags: (tagList || []).map((t) => ({ slug: t.slug, displayName: t.display_name })),
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = CreateBankSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid bank data" },
      { status: 400 },
    );
  }

  const { title, description, visibility, keywords } = parsed.data;
  const { data: bank, error } = await supabase
    .from("question_banks")
    .insert({
      owner_id: user.id,
      title,
      description: description || null,
      visibility,
    })
    .select()
    .single();

  if (error || !bank) {
    return NextResponse.json({ error: error?.message || "Could not create bank" }, { status: 500 });
  }

  const cleanKeywords = [...new Set(keywords.map(normalizeKeyword).filter(Boolean))];
  if (cleanKeywords.length > 0) {
    const { data: upsertedTags } = await supabase
      .from("tags")
      .upsert(
        cleanKeywords.map((slug) => ({ slug, display_name: slug })),
        { onConflict: "slug" },
      )
      .select("id, slug");

    if (upsertedTags && upsertedTags.length > 0) {
      await supabase.from("question_bank_tags").insert(
        upsertedTags.map((t) => ({ bank_id: bank.id, tag_id: t.id })),
      );
    }
  }

  return NextResponse.json({ id: bank.id, shareCode: bank.share_code }, { status: 201 });
}
