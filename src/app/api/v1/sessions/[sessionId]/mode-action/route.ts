import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const ModeActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("buy_upgrade"),
    upgradeKey: z.enum(["COIN_MULTIPLIER", "AUTO_MINER", "STREAK_SHIELD"]),
    guestToken: z.string().trim().optional().nullable(),
  }),
  z.object({
    action: z.literal("finish_endless"),
    guestToken: z.string().trim().optional().nullable(),
  }),
]);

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

  const parsed = ModeActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid mode action" },
      { status: 400 },
    );
  }

  const p_payload =
    parsed.data.action === "buy_upgrade" ? { upgradeKey: parsed.data.upgradeKey } : {};

  const { data, error } = await supabase.rpc("session_mode_action", {
    p_session_id: sessionId,
    p_action: parsed.data.action,
    p_payload,
    p_guest_token: parsed.data.guestToken ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(data);
}
