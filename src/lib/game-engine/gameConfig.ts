/**
 * Central, configurable ruleset for Dyna's scoring, streaks, superpowers, and XP progression.
 * Designed with zero browser/framework dependencies so future native mobile apps can share it directly.
 */

export type QuestionType = "MULTIPLE_CHOICE" | "MULTIPLE_SELECTION" | "TRUE_FALSE" | "SHORT_ANSWER";
export type Difficulty = "EASY" | "MEDIUM" | "HARD";
export type SuperpowerKey = "STREAK_BOOST" | "DOUBLE_POINTS" | "SCORE_BOOST";

export interface SuperpowerState {
  streakBoost: {
    active: boolean;
    cooldownRemaining: number;
  };
  doublePoints: {
    active: boolean;
    cooldownRemaining: number;
  };
  scoreBoost: {
    activeUntil: string | null; // ISO UTC timestamp
    cooldownRemaining: number;
  };
}

export const GAME_CONFIG = {
  scoring: {
    basePoints: 100,
    difficultyMultipliers: {
      EASY: 1.0,
      MEDIUM: 1.15,
      HARD: 1.3,
    } satisfies Record<Difficulty, number>,
    maxSpeedBonus: 50,
    streakStep: 0.1,
    maxStreakMultiplier: 2.0,
  },
  superpowers: {
    STREAK_BOOST: {
      key: "STREAK_BOOST" as const,
      name: "Streak Boost",
      description: "Adds +2 to your streak on the next fully correct answer.",
      cooldownQuestions: 3,
      streakBonusIncrement: 2,
    },
    DOUBLE_POINTS: {
      key: "DOUBLE_POINTS" as const,
      name: "Double Points",
      description: "Multiplies points earned on your next answered question by 2x.",
      cooldownQuestions: 4,
      multiplier: 2.0,
    },
    SCORE_BOOST: {
      key: "SCORE_BOOST" as const,
      name: "Score Boost",
      description: "Multiplies all eligible points by 1.5x for the next 15 seconds.",
      cooldownQuestions: 5,
      durationMs: 15_000,
      multiplier: 1.5,
    },
  },
  progression: {
    scoreToXpFactor: 0.25,
    xpPerCorrectAnswer: 10,
    sessionCompletionBonus: 25,
    pvpWinBonus: 30,
    levelCurve: {
      baseXp: 100,
      linearStep: 50,
      quadraticStep: 15,
      maxLevel: 1000,
    },
  },
  pvp: {
    defaultQuestionCount: 10,
    defaultTimeLimitSeconds: 30,
    feedbackDurationMs: 5_000,
    reconnectGraceMs: 30_000,
  },
} as const;
