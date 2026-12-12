import type { Difficulty, QuestionType } from "../gameConfig";

export type SinglePlayerModeKey =
  | "CLASSIC"
  | "ENDLESS"
  | "BOSS_RAID"
  | "SAVE_THE_SHIP"
  | "KNOWLEDGE_TYCOON";

export type PvpModeKey = "CLASSIC" | "GOLD_HEIST" | "HIGH_STAKES";

export type GameModeKey = SinglePlayerModeKey | PvpModeKey;

export type ModeOutcome = "PLAYING" | "WON" | "LOST";

export interface GameModeMeta<TKey extends GameModeKey = GameModeKey> {
  key: TKey;
  name: string;
  tagline: string;
  description: string;
  badge: string;
}

export const SINGLE_PLAYER_MODES: ReadonlyArray<GameModeMeta<SinglePlayerModeKey>> = [
  {
    key: "CLASSIC",
    name: "Classic Quiz",
    tagline: "Pure speed & streaks",
    description: "Standard Dyna quiz session with speed bonuses, streaks, and superpowers.",
    badge: "Default",
  },
  {
    key: "ENDLESS",
    name: "Endless Mode",
    tagline: "Infinite scroll feed, exit anytime",
    description:
      "Questions repeat infinitely with fresh shuffles. Answer and scroll down to move to the next question, and stop anytime to claim your score and XP.",
    badge: "Endless",
  },
  {
    key: "BOSS_RAID",
    name: "Boss Raid: Titan",
    tagline: "Turn points into damage",
    description:
      "Deal damage to the Titan with every answer, land 3+ streak crits, and shatter shields with Double Points or Hard questions.",
    badge: "RPG Raid",
  },
  {
    key: "SAVE_THE_SHIP",
    name: "Save the Ship",
    tagline: "Keep the hull afloat",
    description:
      "Water rises continuously as you sail. Answer accurately to pump water out and patch leaks before the ship sinks.",
    badge: "Survival",
  },
  {
    key: "KNOWLEDGE_TYCOON",
    name: "Knowledge Tycoon",
    tagline: "Invest & compound coins",
    description:
      "Earn Dyna Coins from answers and spend them in the live shop on multipliers, auto-miners, and streak shields.",
    badge: "Economy",
  },
];

export const PVP_MODES: ReadonlyArray<GameModeMeta<PvpModeKey>> = [
  {
    key: "CLASSIC",
    name: "Classic Duel",
    tagline: "Head-to-head sprint",
    description: "Synchronized 1v1 quiz battle where the highest total score wins.",
    badge: "Standard",
  },
  {
    key: "GOLD_HEIST",
    name: "Gold Heist",
    tagline: "Mystery chests & steals",
    description:
      "Correct answers unlock 3 mystery chests with gold stashes, 2x multipliers, 25% steals, or score swaps.",
    badge: "RNG Heist",
  },
  {
    key: "HIGH_STAKES",
    name: "High-Stakes Showdown",
    tagline: "Bet on your confidence",
    description:
      "Start with 1,000 pts, preview each question's difficulty and type, and wager 100, 250, or 500 pts before answering.",
    badge: "Strategy",
  },
];

export interface EndlessModeState {
  questionsAnswered: number;
  cycle: number;
  outcome: "PLAYING" | "COMPLETED";
}

export interface BossRaidState {
  bossName: string;
  maxBossHp: number;
  bossHp: number;
  playerHp: number;
  maxPlayerHp: number;
  shieldActive: boolean;
  turnsElapsed: number;
  lastEvent: {
    type: "HIT" | "CRIT" | "SHIELD_BROKEN" | "SHIELD_BLOCKED" | "BOSS_ATTACK";
    damageDealt: number;
    playerDamage: number;
    message: string;
  } | null;
  outcome: ModeOutcome;
}

export interface SaveTheShipState {
  hullIntegrity: number;
  waterLevel: number;
  leakRatePerSec: number;
  distanceTraveled: number;
  targetDistance: number;
  lastUpdatedAt: string;
  lastEvent: {
    type: "PUMP" | "EMERGENCY_PUMP" | "PARTIAL_PATCH" | "LEAK";
    waterDelta: number;
    hullDelta: number;
    message: string;
  } | null;
  outcome: ModeOutcome;
}

export type TycoonUpgradeKey = "COIN_MULTIPLIER" | "AUTO_MINER" | "STREAK_SHIELD";

export interface KnowledgeTycoonState {
  coins: number;
  netWorth: number;
  targetCoins: number;
  upgrades: {
    coinMultiplierLevel: number;
    autoMinerLevel: number;
    streakShields: number;
  };
  lastTickAt: string;
  lastEvent: {
    type: "EARNED" | "SHIELDED" | "PENALTY" | "UPGRADE";
    coinsDelta: number;
    passiveEarned: number;
    message: string;
  } | null;
  outcome: ModeOutcome;
}

export type GoldHeistChestType =
  | "GOLD_SMALL"
  | "GOLD_LARGE"
  | "DOUBLE_GOLD"
  | "STEAL_25"
  | "SWAP_GOLD"
  | "ZONK";

export interface GoldHeistEvent {
  participantId: string;
  chestIndex: number;
  chestType: GoldHeistChestType;
  delta: number;
  targetDelta: number;
  message: string;
}

export interface GoldHeistState {
  eligibleParticipantIds: string[];
  pickedBy: Record<string, GoldHeistEvent>;
  lastRoundEvents: GoldHeistEvent[];
}

export interface HighStakesRoundOutcome {
  participantId: string;
  wager: number;
  delta: number;
  newScore: number;
  status: "WON" | "LOST" | "PUSH";
}

export interface HighStakesState {
  startingPoints: number;
  bets: Record<string, number>;
  roundPreview: {
    difficulty: Difficulty | null;
    type: QuestionType;
  } | null;
  lastRoundOutcomes: HighStakesRoundOutcome[];
}
