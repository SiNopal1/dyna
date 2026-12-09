import { GAME_CONFIG } from "./gameConfig";

export interface SessionXpInput {
  totalScore: number;
  correctCount: number;
  isGuest: boolean;
  isPvpWinner?: boolean;
}

export interface LevelProgress {
  level: number;
  totalXp: number;
  xpIntoCurrentLevel: number;
  xpRequiredForNextLevel: number;
  xpRemainingToNextLevel: number;
  progressPercent: number;
}

export function calculateSessionXp(input: SessionXpInput): number {
  if (input.isGuest) return 0;
  const { scoreToXpFactor, xpPerCorrectAnswer, sessionCompletionBonus, pvpWinBonus } =
    GAME_CONFIG.progression;
  return (
    Math.round(Math.max(0, input.totalScore) * scoreToXpFactor) +
    Math.max(0, input.correctCount) * xpPerCorrectAnswer +
    sessionCompletionBonus +
    (input.isPvpWinner ? pvpWinBonus : 0)
  );
}

/**
 * XP required to advance from `level` to `level + 1`:
 *   baseXp + (level - 1) * linearStep + (level - 1)^2 * quadraticStep
 */
export function xpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  const { baseXp, linearStep, quadraticStep } = GAME_CONFIG.progression.levelCurve;
  const delta = safeLevel - 1;
  return baseXp + delta * linearStep + delta * delta * quadraticStep;
}

export function calculateLevelProgress(totalXp: number): LevelProgress {
  const clampedTotal = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = clampedTotal;
  const maxLevel = GAME_CONFIG.progression.levelCurve.maxLevel;

  while (level < maxLevel) {
    const needed = xpForNextLevel(level);
    if (remaining < needed) {
      return {
        level,
        totalXp: clampedTotal,
        xpIntoCurrentLevel: remaining,
        xpRequiredForNextLevel: needed,
        xpRemainingToNextLevel: needed - remaining,
        progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
      };
    }
    remaining -= needed;
    level += 1;
  }

  const finalNeeded = xpForNextLevel(level);
  return {
    level,
    totalXp: clampedTotal,
    xpIntoCurrentLevel: remaining,
    xpRequiredForNextLevel: finalNeeded,
    xpRemainingToNextLevel: 0,
    progressPercent: 100,
  };
}
