import type { Difficulty, QuestionType } from "../gameConfig";
import type { HighStakesState } from "./types";

export const HIGH_STAKES_STARTING_POINTS = 1000;
export const HIGH_STAKES_WAGERS = [100, 250, 500] as const;

export function initHighStakesState(
  roundPreview: { difficulty: Difficulty | null; type: QuestionType } | null = null,
): HighStakesState {
  return {
    startingPoints: HIGH_STAKES_STARTING_POINTS,
    bets: {},
    roundPreview,
    lastRoundOutcomes: [],
  };
}

export function clampHighStakesWager(requestedWager: number, currentPoints: number): number {
  const validBase = HIGH_STAKES_WAGERS.includes(requestedWager as 100 | 250 | 500)
    ? requestedWager
    : HIGH_STAKES_WAGERS[0];
  if (currentPoints <= 0) return 0;
  if (currentPoints < 100) return currentPoints;
  return Math.min(validBase, currentPoints);
}

export function computeHighStakesDelta(
  wager: number,
  isCorrect: boolean,
  isPartial: boolean,
  speedBonus: number,
): { delta: number; status: "WON" | "LOST" | "PUSH" } {
  if (isCorrect) {
    return { delta: wager + Math.max(0, speedBonus), status: "WON" };
  }
  if (isPartial) {
    return { delta: 0, status: "PUSH" };
  }
  return { delta: -wager, status: "LOST" };
}
