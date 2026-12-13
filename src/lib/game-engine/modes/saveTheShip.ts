import type { SuperpowerKey } from "../gameConfig";
import type { ModeOutcome, SaveTheShipState } from "./types";

export interface SaveTheShipAnswerInput {
  isCorrect: boolean;
  isPartial: boolean;
  newStreak: number;
  activeSuperpowers: SuperpowerKey[];
}

export type ShipConditionTier = "low" | "medium" | "high";

export interface ShipVisualCondition {
  hullTier: ShipConditionTier;
  waterTier: ShipConditionTier;
  imageSrc: string;
  tone: "emerald" | "amber" | "red";
  statusLabel: string;
}

const SHIP_CONDITION_TIERS: readonly ShipConditionTier[] = ["high", "medium", "low"];

export const SHIP_STATE_IMAGE_PATHS: readonly string[] = SHIP_CONDITION_TIERS.flatMap(
  (waterTier) =>
    SHIP_CONDITION_TIERS.map(
      (hullTier) => `/images/ship/states/hull-${hullTier}-water-${waterTier}.webp`,
    ),
);

export function getShipVisualCondition(
  hullIntegrity: number,
  waterLevel: number,
): ShipVisualCondition {
  const hullTier: ShipConditionTier =
    hullIntegrity >= 67 ? "high" : hullIntegrity >= 34 ? "medium" : "low";
  const waterTier: ShipConditionTier =
    waterLevel < 34 ? "low" : waterLevel < 67 ? "medium" : "high";

  let tone: ShipVisualCondition["tone"] = "emerald";
  let statusLabel = "Ship Steady";

  if (hullTier === "low" && waterTier === "high") {
    tone = "red";
    statusLabel = "Critical — Sinking!";
  } else if (waterTier === "high") {
    tone = "red";
    statusLabel = "Flooding!";
  } else if (hullTier === "low") {
    tone = "red";
    statusLabel = "Hull Critical!";
  } else if (hullTier === "medium" && waterTier === "medium") {
    tone = "amber";
    statusLabel = "Damaged & Flooding";
  } else if (waterTier === "medium") {
    tone = "amber";
    statusLabel = "Taking On Water";
  } else if (hullTier === "medium") {
    tone = "amber";
    statusLabel = "Hull Damaged";
  }

  return {
    hullTier,
    waterTier,
    imageSrc: `/images/ship/states/hull-${hullTier}-water-${waterTier}.webp`,
    tone,
    statusLabel,
  };
}

function clampPct(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}

export function initSaveTheShipState(
  totalQuestions: number,
  now: Date = new Date(),
): SaveTheShipState {
  return {
    hullIntegrity: 100,
    waterLevel: 0,
    leakRatePerSec: 0.8,
    distanceTraveled: 0,
    targetDistance: Math.max(1, totalQuestions),
    lastUpdatedAt: now.toISOString(),
    lastEvent: null,
    outcome: "PLAYING",
  };
}

export function applySaveTheShipAnswer(
  state: SaveTheShipState,
  input: SaveTheShipAnswerInput,
  elapsedMs: number,
  now: Date = new Date(),
): SaveTheShipState {
  if (state.outcome !== "PLAYING") return state;

  const safeElapsedSec = Math.max(0, elapsedMs) / 1000;
  const passiveRise = Math.min(25, safeElapsedSec * state.leakRatePerSec);

  let waterLevel = state.waterLevel + passiveRise;
  let hullIntegrity = state.hullIntegrity;
  let leakRatePerSec = state.leakRatePerSec;
  let lastEvent: SaveTheShipState["lastEvent"];

  if (input.isCorrect) {
    const emergencyPump = input.activeSuperpowers.includes("STREAK_BOOST");
    const basePump = 14 + Math.min(10, input.newStreak * 2);
    const pumpAmount = basePump * (emergencyPump ? 2 : 1);
    waterLevel -= pumpAmount;
    hullIntegrity += 6;
    leakRatePerSec = Math.max(0.5, Math.round((leakRatePerSec - 0.15) * 100) / 100);

    const netWaterDelta = Math.round((passiveRise - pumpAmount) * 10) / 10;
    lastEvent = {
      type: emergencyPump ? "EMERGENCY_PUMP" : "PUMP",
      waterDelta: netWaterDelta,
      hullDelta: 6,
      message: emergencyPump
        ? `Emergency Pump! Drained ${pumpAmount}% water and patched +6% hull.`
        : `Pumped ${pumpAmount}% water and patched +6% hull.`,
    };
  } else if (input.isPartial) {
    waterLevel -= 6;
    const netWaterDelta = Math.round((passiveRise - 6) * 10) / 10;
    lastEvent = {
      type: "PARTIAL_PATCH",
      waterDelta: netWaterDelta,
      hullDelta: 0,
      message: "Partial patch: pumped 6% water.",
    };
  } else {
    hullIntegrity -= 18;
    waterLevel += 12;
    leakRatePerSec = Math.min(3.0, Math.round((leakRatePerSec + 0.4) * 100) / 100);
    lastEvent = {
      type: "LEAK",
      waterDelta: Math.round((passiveRise + 12) * 10) / 10,
      hullDelta: -18,
      message: "Hull breach! -18% hull integrity and +12% water surge.",
    };
  }

  waterLevel = clampPct(waterLevel);
  hullIntegrity = clampPct(hullIntegrity);
  const distanceTraveled = state.distanceTraveled + 1;

  let outcome: ModeOutcome = "PLAYING";
  if (waterLevel >= 100 || hullIntegrity <= 0) {
    outcome = "LOST";
  } else if (distanceTraveled >= state.targetDistance) {
    outcome = "WON";
  }

  return {
    ...state,
    hullIntegrity,
    waterLevel,
    leakRatePerSec,
    distanceTraveled,
    lastUpdatedAt: now.toISOString(),
    lastEvent,
    outcome,
  };
}
