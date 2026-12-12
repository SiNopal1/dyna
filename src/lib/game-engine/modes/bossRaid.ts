import type { Difficulty, SuperpowerKey } from "../gameConfig";
import type { BossRaidState, ModeOutcome } from "./types";

export interface BossRaidAnswerInput {
  isCorrect: boolean;
  isPartial: boolean;
  pointsAwarded: number;
  newStreak: number;
  activeSuperpowers: SuperpowerKey[];
  difficulty: Difficulty | null;
}

export function initBossRaidState(totalQuestions: number): BossRaidState {
  const maxBossHp = Math.max(600, totalQuestions * 120);
  return {
    bossName: "Titan of Ignorance",
    maxBossHp,
    bossHp: maxBossHp,
    playerHp: 4,
    maxPlayerHp: 4,
    shieldActive: false,
    turnsElapsed: 0,
    lastEvent: null,
    outcome: "PLAYING",
  };
}

export function applyBossRaidAnswer(
  state: BossRaidState,
  input: BossRaidAnswerInput,
  isLastQuestion: boolean,
): BossRaidState {
  if (state.outcome !== "PLAYING") return state;

  let bossHp = state.bossHp;
  let playerHp = state.playerHp;
  const nextTurns = state.turnsElapsed + 1;
  let lastEvent: BossRaidState["lastEvent"];

  if (input.isCorrect || input.isPartial) {
    let damage = Math.max(50, input.pointsAwarded);
    const isCrit = input.newStreak >= 3;
    if (isCrit) {
      damage = Math.round(damage * 1.5);
    }

    const canShatterShield =
      input.activeSuperpowers.includes("DOUBLE_POINTS") ||
      input.difficulty === "HARD" ||
      isCrit;

    if (state.shieldActive) {
      if (canShatterShield) {
        bossHp = Math.max(0, bossHp - damage);
        lastEvent = {
          type: "SHIELD_BROKEN",
          damageDealt: damage,
          playerDamage: 0,
          message: `Shield shattered for ${damage} damage!`,
        };
      } else {
        const reducedDamage = Math.round(damage * 0.5);
        bossHp = Math.max(0, bossHp - reducedDamage);
        lastEvent = {
          type: "SHIELD_BLOCKED",
          damageDealt: reducedDamage,
          playerDamage: 0,
          message: `Shield absorbed half the blow (${reducedDamage} dmg), then broke.`,
        };
      }
    } else {
      bossHp = Math.max(0, bossHp - damage);
      lastEvent = {
        type: isCrit ? "CRIT" : "HIT",
        damageDealt: damage,
        playerDamage: 0,
        message: isCrit
          ? `CRITICAL STRIKE! Dealt ${damage} damage!`
          : `Hit the Titan for ${damage} damage.`,
      };
    }
  } else {
    playerHp = Math.max(0, playerHp - 1);
    lastEvent = {
      type: "BOSS_ATTACK",
      damageDealt: 0,
      playerDamage: 1,
      message: "Missed! The Titan struck you for 1 Heart.",
    };
  }

  let outcome: ModeOutcome = "PLAYING";
  if (bossHp <= 0) {
    outcome = "WON";
  } else if (playerHp <= 0 || isLastQuestion) {
    outcome = "LOST";
  }

  const nextShieldActive = outcome === "PLAYING" && nextTurns % 4 === 3 && bossHp > 0;

  return {
    ...state,
    bossHp,
    playerHp,
    shieldActive: nextShieldActive,
    turnsElapsed: nextTurns,
    lastEvent,
    outcome,
  };
}
