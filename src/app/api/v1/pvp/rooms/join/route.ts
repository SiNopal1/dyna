import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const JoinRoomSchema = z.object({
  roomCode: z.string().trim().min(4).max(10),
  guestToken: z.string().trim().optional().nullable(),
  displayName: z.string().trim().max(28).optional().nullable(),
});

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = JoinRoomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid room code" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("pvp_join_room", {
    p_room_code: parsed.data.roomCode,
    p_guest_token: parsed.data.guestToken ?? null,
    p_display_name: parsed.data.displayName ?? null,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json(data);
}
