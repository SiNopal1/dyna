import { GAME_CONFIG, type SuperpowerKey, type SuperpowerState } from "./gameConfig";

export function createInitialSuperpowerState(): SuperpowerState {
  return {
    streakBoost: { active: false, cooldownRemaining: 0 },
    doublePoints: { active: false, cooldownRemaining: 0 },
    scoreBoost: { activeUntil: null, cooldownRemaining: 0 },
  };
}

export function isScoreBoostActive(state: SuperpowerState, now: Date = new Date()): boolean {
  if (!state.scoreBoost.activeUntil) return false;
  return now.getTime() <= new Date(state.scoreBoost.activeUntil).getTime();
}

export function getScoreBoostRemainingMs(state: SuperpowerState, now: Date = new Date()): number {
  if (!state.scoreBoost.activeUntil) return 0;
  return Math.max(0, new Date(state.scoreBoost.activeUntil).getTime() - now.getTime());
}

export function canActivateSuperpower(
  state: SuperpowerState,
  power: SuperpowerKey,
  now: Date = new Date(),
): { ok: boolean; reason?: string } {
  if (power === "STREAK_BOOST") {
    if (state.streakBoost.active) return { ok: false, reason: "Streak Boost is already active" };
    if (state.streakBoost.cooldownRemaining > 0) {
      return { ok: false, reason: `Cooldown: ${state.streakBoost.cooldownRemaining} questions left` };
    }
    return { ok: true };
  }

  if (power === "DOUBLE_POINTS") {
    if (state.doublePoints.active) return { ok: false, reason: "Double Points is already active" };
    if (state.doublePoints.cooldownRemaining > 0) {
      return { ok: false, reason: `Cooldown: ${state.doublePoints.cooldownRemaining} questions left` };
    }
    return { ok: true };
  }

  if (isScoreBoostActive(state, now)) {
    return { ok: false, reason: "Score Boost is already active" };
  }
  if (state.scoreBoost.cooldownRemaining > 0) {
    return { ok: false, reason: `Cooldown: ${state.scoreBoost.cooldownRemaining} questions left` };
  }
  return { ok: true };
}

export function activateSuperpower(
  state: SuperpowerState,
  power: SuperpowerKey,
  now: Date = new Date(),
): SuperpowerState {
  const check = canActivateSuperpower(state, power, now);
  if (!check.ok) {
    throw new Error(check.reason);
  }

  if (power === "STREAK_BOOST") {
    return {
      ...state,
      streakBoost: { ...state.streakBoost, active: true },
    };
  }
  if (power === "DOUBLE_POINTS") {
    return {
      ...state,
      doublePoints: { ...state.doublePoints, active: true },
    };
  }

  const expiresAt = new Date(now.getTime() + GAME_CONFIG.superpowers.SCORE_BOOST.durationMs);
  return {
    ...state,
    scoreBoost: { ...state.scoreBoost, activeUntil: expiresAt.toISOString() },
  };
}

export function getActiveSuperpowerKeys(
  state: SuperpowerState,
  now: Date = new Date(),
): SuperpowerKey[] {
  const keys: SuperpowerKey[] = [];
  if (state.streakBoost.active) keys.push("STREAK_BOOST");
  if (state.doublePoints.active) keys.push("DOUBLE_POINTS");
  if (isScoreBoostActive(state, now)) keys.push("SCORE_BOOST");
  return keys;
}

/**
 * Combines all active point multipliers multiplicatively (e.g. Double Points 2.0 * Score Boost 1.5 = 3.0).
 */
export function getActivePointMultiplier(
  state: SuperpowerState,
  now: Date = new Date(),
): number {
  let mult = 1.0;
  if (state.doublePoints.active) {
    mult *= GAME_CONFIG.superpowers.DOUBLE_POINTS.multiplier;
  }
  if (isScoreBoostActive(state, now)) {
    mult *= GAME_CONFIG.superpowers.SCORE_BOOST.multiplier;
  }
  return mult;
}

/**
 * Advances independent cooldowns after each submitted answer.
 */
export function tickSuperpowersAfterAnswer(
  state: SuperpowerState,
  now: Date = new Date(),
): SuperpowerState {
  const nextStreakCd = state.streakBoost.active
    ? GAME_CONFIG.superpowers.STREAK_BOOST.cooldownQuestions
    : Math.max(0, state.streakBoost.cooldownRemaining - 1);

  const nextDoubleCd = state.doublePoints.active
    ? GAME_CONFIG.superpowers.DOUBLE_POINTS.cooldownQuestions
    : Math.max(0, state.doublePoints.cooldownRemaining - 1);

  let nextScoreUntil = state.scoreBoost.activeUntil;
  let nextScoreCd = state.scoreBoost.cooldownRemaining;

  if (nextScoreUntil && now.getTime() > new Date(nextScoreUntil).getTime()) {
    nextScoreUntil = null;
    nextScoreCd =
      nextScoreCd === 0
        ? GAME_CONFIG.superpowers.SCORE_BOOST.cooldownQuestions
        : Math.max(0, nextScoreCd - 1);
  } else if (!nextScoreUntil) {
    nextScoreCd = Math.max(0, nextScoreCd - 1);
  }

  return {
    streakBoost: { active: false, cooldownRemaining: nextStreakCd },
    doublePoints: { active: false, cooldownRemaining: nextDoubleCd },
    scoreBoost: { activeUntil: nextScoreUntil, cooldownRemaining: nextScoreCd },
  };
}
