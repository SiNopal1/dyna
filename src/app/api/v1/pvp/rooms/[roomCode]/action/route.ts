import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ready"),
    roomId: z.string().uuid(),
    participantId: z.string().uuid(),
    guestToken: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("superpower"),
    roomId: z.string().uuid(),
    participantId: z.string().uuid(),
    power: z.enum(["STREAK_BOOST", "DOUBLE_POINTS", "SCORE_BOOST"]),
    guestToken: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("answer"),
    roomId: z.string().uuid(),
    participantId: z.string().uuid(),
    selectedOptionIds: z.array(z.string().trim()).default([]),
    guestToken: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("advance"),
    roomId: z.string().uuid(),
    participantId: z.string().uuid(),
    markReady: z.boolean().default(true),
    guestToken: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("connection"),
    roomId: z.string().uuid(),
    participantId: z.string().uuid(),
    status: z.enum(["CONNECTED", "DISCONNECTED"]),
    guestToken: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("leave"),
    roomId: z.string().uuid(),
    participantId: z.string().uuid(),
    guestToken: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("place_bet"),
    roomId: z.string().uuid(),
    participantId: z.string().uuid(),
    wager: z.number().int().min(1).max(500),
    guestToken: z.string().nullable().optional(),
  }),
  z.object({
    action: z.literal("pick_chest"),
    roomId: z.string().uuid(),
    participantId: z.string().uuid(),
    chestIndex: z.number().int().min(0).max(2),
    guestToken: z.string().nullable().optional(),
  }),
]);

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid PvP action" },
      { status: 400 },
    );
  }

  const p = parsed.data;
  let rpcName = "";
  let rpcArgs: Record<string, unknown> = {};

  switch (p.action) {
    case "ready":
      rpcName = "pvp_toggle_ready";
      rpcArgs = {
        p_room_id: p.roomId,
        p_participant_id: p.participantId,
        p_guest_token: p.guestToken ?? null,
      };
      break;
    case "superpower":
      rpcName = "pvp_activate_superpower";
      rpcArgs = {
        p_room_id: p.roomId,
        p_participant_id: p.participantId,
        p_power: p.power,
        p_guest_token: p.guestToken ?? null,
      };
      break;
    case "answer":
      rpcName = "pvp_submit_answer";
      rpcArgs = {
        p_room_id: p.roomId,
        p_participant_id: p.participantId,
        p_selected_option_ids: p.selectedOptionIds,
        p_guest_token: p.guestToken ?? null,
      };
      break;
    case "advance":
      rpcName = "pvp_advance_round";
      rpcArgs = {
        p_room_id: p.roomId,
        p_participant_id: p.participantId,
        p_mark_ready: p.markReady,
        p_guest_token: p.guestToken ?? null,
      };
      break;
    case "connection":
      rpcName = "pvp_set_connection_status";
      rpcArgs = {
        p_room_id: p.roomId,
        p_participant_id: p.participantId,
        p_status: p.status,
        p_guest_token: p.guestToken ?? null,
      };
      break;
    case "leave":
      rpcName = "pvp_leave_room";
      rpcArgs = {
        p_room_id: p.roomId,
        p_participant_id: p.participantId,
        p_guest_token: p.guestToken ?? null,
      };
      break;
    case "place_bet":
      rpcName = "pvp_mode_action";
      rpcArgs = {
        p_room_id: p.roomId,
        p_participant_id: p.participantId,
        p_mode_action: "place_bet",
        p_payload: { wager: p.wager },
        p_guest_token: p.guestToken ?? null,
      };
      break;
    case "pick_chest":
      rpcName = "pvp_mode_action";
      rpcArgs = {
        p_room_id: p.roomId,
        p_participant_id: p.participantId,
        p_mode_action: "pick_chest",
        p_payload: { chestIndex: p.chestIndex },
        p_guest_token: p.guestToken ?? null,
      };
      break;
  }

  const { data, error } = await supabase.rpc(rpcName, rpcArgs);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json(data);
}
