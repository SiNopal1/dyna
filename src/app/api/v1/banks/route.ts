import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const CreateBankSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters").max(140),
  description: z.string().trim().max(1000).optional().nullable(),
  visibility: z.enum(["PRIVATE", "PUBLIC", "UNLISTED"]).default("PRIVATE"),
});

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const scope = searchParams.get("scope") === "mine" ? "mine" : "public";
  const q = (searchParams.get("q") || "").trim();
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

  let query = supabase
    .from("question_banks")
    .select(
      "id, owner_id, title, description, visibility, share_code, question_count, author_label, created_at, updated_at, profiles(username)",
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

  const { data: rows, count, error } = await query
    .order("updated_at", { ascending: false })
    .range(from, to);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const items = (rows || []).map((row: Record<string, unknown>) => {
    const prof = row.profiles as { username?: string } | null;
    return {
      id: row.id,
      ownerId: row.owner_id,
      title: row.title,
      description: row.description,
      visibility: row.visibility,
      shareCode: row.share_code,
      questionCount: row.question_count,
      authorLabel: prof?.username || (row.author_label as string | null) || "Dyna",
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });

  return NextResponse.json({
    items,
    total: count || 0,
    page,
    pageSize,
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

  const { title, description, visibility } = parsed.data;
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

  return NextResponse.json({ id: bank.id, shareCode: bank.share_code }, { status: 201 });
}
