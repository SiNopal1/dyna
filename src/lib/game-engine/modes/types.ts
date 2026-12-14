import type { Difficulty, QuestionType } from "../gameConfig";

export type SinglePlayerModeKey =
  | "CLASSIC"
  | "ENDLESS"
  | "BOSS_RAID"
  | "SAVE_THE_SHIP"
  | "KNOWLEDGE_TYCOON"
  | "ALCHEMIST";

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
    tagline: "Build assets, ride markets & beat Rival AI",
    description:
      "Invest Dyna Coins into 6 synergistic assets, react to live market cycles, complete contracts, make boardroom deals, and out-value your Rival AI to IPO.",
    badge: "Economy",
  },
  {
    key: "ALCHEMIST",
    name: "Alchemist",
    tagline: "Brew potions by precision — exact hits earn Mythic bonus",
    description:
      "Every question is a potion recipe. Closer answers brew rarer potions (Common -> Rare -> Epic) for more Gold, while exact answers brew a Mythic Elixir with a huge bonus!",
    badge: "Potion Lab",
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

export type TycoonAssetKey =
  | "RESEARCH_LAB"
  | "DATA_CENTER"
  | "VENTURE_FUND"
  | "MEDIA_AGENCY"
  | "RISK_DESK"
  | "SYNERGY_HUB";

export type TycoonMarketPhase = "BULL" | "BEAR" | "HYPE" | "AUDIT" | "GRANT";

export type TycoonRivalProfile = "STEADY_CORP" | "BLITZ_VENTURES" | "APEX_SYNDICATE";

export type TycoonSynergyKey = "COMPOUND_ENGINE" | "VIRAL_UNICORN" | "CRISIS_PROFITEER";

export type TycoonTier = "GARAGE" | "SEED" | "SERIES_A" | "SERIES_B" | "UNICORN";

export type TycoonActionPayload =
  | { action: "buy_asset"; assetKey: TycoonAssetKey }
  | { action: "resolve_event"; choiceId: string }
  | { action: "select_contract"; contractId: string }
  | { action: "market_disrupt" };

export interface TycoonContract {
  id: string;
  type: "SPEED_STREAK" | "HARD_SOLVE" | "CLEAN_STREAK" | "NO_SPEND";
  title: string;
  description: string;
  progress: number;
  target: number;
  rewardCoins: number;
  rewardAsset?: TycoonAssetKey | null;
  rewardLabel: string;
}

export interface TycoonBoardroomChoice {
  id: string;
  label: string;
  detail: string;
  cost?: number;
  tone: "brand" | "amber" | "emerald" | "neutral";
}

export interface TycoonBoardroomEvent {
  id: string;
  key: "ANGEL_PITCH" | "ALL_IN_RD" | "HOSTILE_MERGER" | "MARKET_INSIDER";
  title: string;
  description: string;
  choices: TycoonBoardroomChoice[];
}

export interface TycoonBreakdown {
  answerCoins: number;
  dividendCoins: number;
  interestCoins: number;
  contractBonus: number;
  eventDelta: number;
  penaltyOrTax: number;
  totalDelta: number;
  activeSynergies: TycoonSynergyKey[];
  isIpoSprint: boolean;
}

export interface KnowledgeTycoonState {
  version: 2;
  seed: number;
  coins: number;
  investedValue: number;
  netWorth: number;
  targetCoins: number;
  turnCount: number;
  totalQuestions: number;
  tier: TycoonTier;
  assets: Record<TycoonAssetKey, number>;
  activeSynergies: TycoonSynergyKey[];
  market: {
    phase: TycoonMarketPhase;
    turnsLeft: number;
    nextPhase: TycoonMarketPhase;
    grantDiscountUsed: boolean;
  };
  rival: {
    profile: TycoonRivalProfile;
    name: string;
    netWorth: number;
    lastDelta: number;
    disruptCooldown: number;
  };
  activeContract: TycoonContract | null;
  contractOffers: TycoonContract[];
  pendingEvent: TycoonBoardroomEvent | null;
  effects: {
    angelCutTurns: number;
    rdBetActive: boolean;
    riskShieldReady: boolean;
    riskShieldCooldown: number;
    equityBonusPct: number;
    insiderRevealed: boolean;
    spentThisTurn: boolean;
  };
  lastBreakdown: TycoonBreakdown | null;
  lastEvent: {
    type: "EARNED" | "SHIELDED" | "PENALTY" | "ASSET" | "EVENT" | "CONTRACT" | "DISRUPT";
    coinsDelta: number;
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

export type PotionTier = "MYTHIC" | "EPIC" | "RARE" | "COMMON" | "FIZZLED";

export type AlchemistRank = "APPRENTICE" | "HERBALIST" | "ADEPT" | "MASTER" | "PHILOSOPHER";

export type AlchemistActionPayload = { action: "activate_catalyst" };

export interface AlchemistState {
  gold: number;
  targetGold: number;
  essence: number;
  catalystActive: boolean;
  mythicChain: number;
  bestMythicChain: number;
  potionsBrewed: number;
  totalQuestions: number;
  rank: AlchemistRank;
  tiers: Record<PotionTier, number>;
  lastBrew: {
    tier: PotionTier;
    potionName: string;
    accuracyPct: number;
    goldEarned: number;
    exactBonusGold: number;
    essenceGained: number;
    catalystUsed: boolean;
    message: string;
  } | null;
  outcome: ModeOutcome;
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
