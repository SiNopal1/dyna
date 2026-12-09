import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const ActivateSchema = z.object({
  power: z.enum(["STREAK_BOOST", "DOUBLE_POINTS", "SCORE_BOOST"]),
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

  const parsed = ActivateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid superpower payload" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("activate_session_superpower", {
    p_session_id: sessionId,
    p_power: parsed.data.power,
    p_guest_token: parsed.data.guestToken ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json(data);
}
