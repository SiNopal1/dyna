import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const ModeActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("buy_asset"),
    assetKey: z.enum([
      "RESEARCH_LAB",
      "DATA_CENTER",
      "VENTURE_FUND",
      "MEDIA_AGENCY",
      "RISK_DESK",
      "SYNERGY_HUB",
    ]),
    guestToken: z.string().trim().optional().nullable(),
  }),
  z.object({
    action: z.literal("resolve_event"),
    choiceId: z.string().trim().min(1).max(64),
    guestToken: z.string().trim().optional().nullable(),
  }),
  z.object({
    action: z.literal("select_contract"),
    contractId: z.string().trim().min(1).max(64),
    guestToken: z.string().trim().optional().nullable(),
  }),
  z.object({
    action: z.literal("market_disrupt"),
    guestToken: z.string().trim().optional().nullable(),
  }),
  z.object({
    action: z.literal("activate_catalyst"),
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

  let p_payload: Record<string, string> = {};
  if (parsed.data.action === "buy_asset") {
    p_payload = { assetKey: parsed.data.assetKey };
  } else if (parsed.data.action === "resolve_event") {
    p_payload = { choiceId: parsed.data.choiceId };
  } else if (parsed.data.action === "select_contract") {
    p_payload = { contractId: parsed.data.contractId };
  }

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
