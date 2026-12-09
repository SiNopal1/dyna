import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;
  const guestToken = request.headers.get("x-guest-token");
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_session_results", {
    p_session_id: sessionId,
    p_guest_token: guestToken,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json(data);
}
