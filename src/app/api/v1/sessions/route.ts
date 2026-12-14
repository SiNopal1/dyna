import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const StartSessionSchema = z.object({
  bankId: z.string().uuid().optional().nullable(),
  shareCode: z.string().trim().optional().nullable(),
  guestToken: z.string().trim().optional().nullable(),
  guestName: z.string().trim().max(28).optional().nullable(),
  config: z
    .object({
      questionCount: z.number().int().min(1).default(10),
      timeLimitSeconds: z.number().int().min(0).max(60).default(30),
      shuffle: z.boolean().default(true),
      gameMode: z
        .enum([
          "CLASSIC",
          "ENDLESS",
          "BOSS_RAID",
          "SAVE_THE_SHIP",
          "KNOWLEDGE_TYCOON",
          "ALCHEMIST",
        ])
        .default("CLASSIC"),
    })
    .default({ questionCount: 10, timeLimitSeconds: 30, shuffle: true, gameMode: "CLASSIC" }),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = StartSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid session config" },
      { status: 400 },
    );
  }

  const { data, error } = await supabase.rpc("start_single_player_session", {
    p_bank_id: parsed.data.bankId ?? null,
    p_share_code: parsed.data.shareCode ?? null,
    p_config: parsed.data.config,
    p_guest_token: parsed.data.guestToken ?? null,
    p_guest_name: parsed.data.guestName ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json(data, { status: 201 });
}
