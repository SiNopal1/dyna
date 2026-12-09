import { GAME_CONFIG, type Difficulty, type QuestionType, type SuperpowerKey, type SuperpowerState } from "./gameConfig";
import { getActivePointMultiplier, getActiveSuperpowerKeys, tickSuperpowersAfterAnswer } from "./superpowers";

export interface CorrectnessResult {
  ratio: number; // [0, 1]
  isCorrect: boolean; // fully correct
  isPartial: boolean; // partially correct (Multiple Selection only)
}

export interface ScoreEvaluationInput {
  type: QuestionType;
  correctOptionIds: string[];
  selectedOptionIds: string[];
  difficulty: Difficulty | null;
  timeLimitSeconds: number; // 0 = untimed
  responseTimeMs: number;
  currentStreak: number;
  superpowerState: SuperpowerState;
  now?: Date;
}

export interface ScoreEvaluationResult extends CorrectnessResult {
  basePoints: number;
  speedBonus: number;
  streakMultiplier: number;
  superpowerMultiplier: number;
  pointsAwarded: number;
  newStreak: number;
  activeSuperpowers: SuperpowerKey[];
  nextSuperpowerState: SuperpowerState;
}

/**
 * Evaluates answer correctness.
 * For Multiple Selection, uses precision-penalized partial credit:
 *   ratio = max(0, (correctSelected - wrongSelected) / totalCorrect)
 * This rewards partial knowledge while ensuring selecting extra/all options never pays off.
 */
export function evaluateCorrectness(
  type: QuestionType,
  correctOptionIds: string[],
  selectedOptionIds: string[],
): CorrectnessResult {
  const correctSet = new Set(correctOptionIds);
  const selectedSet = new Set(selectedOptionIds);

  if (type === "MULTIPLE_CHOICE" || type === "TRUE_FALSE") {
    const isExact =
      selectedSet.size === 1 &&
      correctSet.size === 1 &&
      [...selectedSet][0] === [...correctSet][0];
    return {
      ratio: isExact ? 1 : 0,
      isCorrect: isExact,
      isPartial: false,
    };
  }

  if (correctSet.size === 0) {
    return { ratio: 0, isCorrect: false, isPartial: false };
  }

  let correctSelected = 0;
  let wrongSelected = 0;
  for (const id of selectedSet) {
    if (correctSet.has(id)) {
      correctSelected += 1;
    } else {
      wrongSelected += 1;
    }
  }

  const isExact = wrongSelected === 0 && correctSelected === correctSet.size;
  if (isExact) {
    return { ratio: 1, isCorrect: true, isPartial: false };
  }

  const ratio = Math.max(0, (correctSelected - wrongSelected) / correctSet.size);
  return {
    ratio,
    isCorrect: false,
    isPartial: ratio > 0,
  };
}

/**
 * Calculates full question points, streak updates, combined superpower multipliers, and next cooldowns.
 */
export function calculateQuestionScore(input: ScoreEvaluationInput): ScoreEvaluationResult {
  const now = input.now ?? new Date();
  const correctness = evaluateCorrectness(input.type, input.correctOptionIds, input.selectedOptionIds);

  const diffMult = input.difficulty
    ? GAME_CONFIG.scoring.difficultyMultipliers[input.difficulty]
    : 1.0;
  const basePoints = Math.round(GAME_CONFIG.scoring.basePoints * diffMult);

  let speedBonus = 0;
  if (input.timeLimitSeconds > 0 && correctness.ratio > 0) {
    const limitMs = input.timeLimitSeconds * 1000;
    const clampedResp = Math.max(0, input.responseTimeMs);
    const ratioRemaining = Math.max(0, (limitMs - clampedResp) / limitMs);
    speedBonus = Math.round(GAME_CONFIG.scoring.maxSpeedBonus * ratioRemaining);
  }

  const streakBoostActive = input.superpowerState.streakBoost.active;
  let newStreak: number;
  if (correctness.isCorrect) {
    const increment = streakBoostActive
      ? GAME_CONFIG.superpowers.STREAK_BOOST.streakBonusIncrement
      : 1;
    newStreak = input.currentStreak + increment;
  } else if (correctness.isPartial) {
    // Partial credit preserves streak without incrementing or breaking it
    newStreak = input.currentStreak;
  } else {
    newStreak = 0;
  }

  const activeSuperpowers = getActiveSuperpowerKeys(input.superpowerState, now);
  const superpowerMultiplier = getActivePointMultiplier(input.superpowerState, now);

  let streakMultiplier = 1.0;
  let pointsAwarded = 0;
  if (correctness.ratio > 0) {
    streakMultiplier = Math.min(
      GAME_CONFIG.scoring.maxStreakMultiplier,
      1.0 + GAME_CONFIG.scoring.streakStep * newStreak,
    );
    pointsAwarded = Math.round(
      correctness.ratio * (basePoints + speedBonus) * streakMultiplier * superpowerMultiplier,
    );
  }

  const nextSuperpowerState = tickSuperpowersAfterAnswer(input.superpowerState, now);

  return {
    ...correctness,
    basePoints,
    speedBonus,
    streakMultiplier,
    superpowerMultiplier,
    pointsAwarded,
    newStreak,
    activeSuperpowers,
    nextSuperpowerState,
  };
}
