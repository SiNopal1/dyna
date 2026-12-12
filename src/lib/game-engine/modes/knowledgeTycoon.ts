import type { KnowledgeTycoonState, ModeOutcome, TycoonUpgradeKey } from "./types";

export const TYCOON_UPGRADES = {
  COIN_MULTIPLIER: {
    key: "COIN_MULTIPLIER" as const,
    name: "Coin Multiplier",
    description: "+0.5x Dyna Coins per correct answer",
    costs: [150, 350, 700, 1200, 2000] as readonly number[],
    maxLevel: 5,
  },
  AUTO_MINER: {
    key: "AUTO_MINER" as const,
    name: "Auto-Miner",
    description: "+25 passive coins every 5 seconds",
    costs: [200, 450, 900, 1500, 2500] as readonly number[],
    maxLevel: 5,
  },
  STREAK_SHIELD: {
    key: "STREAK_SHIELD" as const,
    name: "Coin Shield",
    description: "Blocks the 10% coin penalty on a wrong answer",
    cost: 250,
    maxShields: 3,
  },
} as const;

export interface KnowledgeTycoonAnswerInput {
  isCorrect: boolean;
  isPartial: boolean;
  pointsAwarded: number;
}

export function initKnowledgeTycoonState(
  totalQuestions: number,
  now: Date = new Date(),
): KnowledgeTycoonState {
  return {
    coins: 100,
    netWorth: 100,
    targetCoins: Math.max(1500, totalQuestions * 300),
    upgrades: {
      coinMultiplierLevel: 0,
      autoMinerLevel: 0,
      streakShields: 0,
    },
    lastTickAt: now.toISOString(),
    lastEvent: null,
    outcome: "PLAYING",
  };
}

export function getTycoonUpgradeCost(
  state: KnowledgeTycoonState,
  upgradeKey: TycoonUpgradeKey,
): number | null {
  if (upgradeKey === "COIN_MULTIPLIER") {
    const lvl = state.upgrades.coinMultiplierLevel;
    return lvl < TYCOON_UPGRADES.COIN_MULTIPLIER.maxLevel
      ? TYCOON_UPGRADES.COIN_MULTIPLIER.costs[lvl]
      : null;
  }
  if (upgradeKey === "AUTO_MINER") {
    const lvl = state.upgrades.autoMinerLevel;
    return lvl < TYCOON_UPGRADES.AUTO_MINER.maxLevel
      ? TYCOON_UPGRADES.AUTO_MINER.costs[lvl]
      : null;
  }
  return state.upgrades.streakShields < TYCOON_UPGRADES.STREAK_SHIELD.maxShields
    ? TYCOON_UPGRADES.STREAK_SHIELD.cost
    : null;
}

export function applyKnowledgeTycoonAnswer(
  state: KnowledgeTycoonState,
  input: KnowledgeTycoonAnswerInput,
  elapsedMs: number,
  isLastQuestion: boolean,
  now: Date = new Date(),
): KnowledgeTycoonState {
  if (state.outcome !== "PLAYING") return state;

  const passiveTicks = Math.min(12, Math.floor(Math.max(0, elapsedMs) / 5000));
  const passiveEarned = passiveTicks * state.upgrades.autoMinerLevel * 25;

  let coins = state.coins + passiveEarned;
  let netWorth = state.netWorth + passiveEarned;
  let streakShields = state.upgrades.streakShields;
  let lastEvent: KnowledgeTycoonState["lastEvent"];

  if (input.isCorrect || input.isPartial) {
    const mult = 1 + state.upgrades.coinMultiplierLevel * 0.5;
    const coinsEarned = Math.round(input.pointsAwarded * mult);
    coins += coinsEarned;
    netWorth += coinsEarned;
    lastEvent = {
      type: "EARNED",
      coinsDelta: coinsEarned + passiveEarned,
      passiveEarned,
      message:
        passiveEarned > 0
          ? `Earned +${coinsEarned} coins (+${passiveEarned} passive).`
          : `Earned +${coinsEarned} Dyna Coins!`,
    };
  } else if (streakShields > 0) {
    streakShields -= 1;
    lastEvent = {
      type: "SHIELDED",
      coinsDelta: passiveEarned,
      passiveEarned,
      message: "Coin Shield absorbed the 10% wrong-answer penalty!",
    };
  } else {
    const penalty = Math.round(coins * 0.1);
    coins = Math.max(0, coins - penalty);
    lastEvent = {
      type: "PENALTY",
      coinsDelta: passiveEarned - penalty,
      passiveEarned,
      message: `Market dip! Lost ${penalty} coins (10%).`,
    };
  }

  let outcome: ModeOutcome = "PLAYING";
  if (netWorth >= state.targetCoins) {
    outcome = "WON";
  } else if (isLastQuestion) {
    outcome = "LOST";
  }

  return {
    ...state,
    coins,
    netWorth,
    upgrades: {
      ...state.upgrades,
      streakShields,
    },
    lastTickAt: now.toISOString(),
    lastEvent,
    outcome,
  };
}

export function buyTycoonUpgrade(
  state: KnowledgeTycoonState,
  upgradeKey: TycoonUpgradeKey,
): { ok: true; state: KnowledgeTycoonState } | { ok: false; error: string } {
  if (state.outcome !== "PLAYING") {
    return { ok: false, error: "Session is already finished" };
  }

  const cost = getTycoonUpgradeCost(state, upgradeKey);
  if (cost === null) {
    return { ok: false, error: "Upgrade is already at max capacity" };
  }
  if (state.coins < cost) {
    return { ok: false, error: "Not enough Dyna Coins" };
  }

  const nextUpgrades = { ...state.upgrades };
  let label = "";
  if (upgradeKey === "COIN_MULTIPLIER") {
    nextUpgrades.coinMultiplierLevel += 1;
    label = `Coin Multiplier Lv.${nextUpgrades.coinMultiplierLevel}`;
  } else if (upgradeKey === "AUTO_MINER") {
    nextUpgrades.autoMinerLevel += 1;
    label = `Auto-Miner Lv.${nextUpgrades.autoMinerLevel}`;
  } else {
    nextUpgrades.streakShields += 1;
    label = `Coin Shield (${nextUpgrades.streakShields}/3)`;
  }

  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - cost,
      upgrades: nextUpgrades,
      lastEvent: {
        type: "UPGRADE",
        coinsDelta: -cost,
        passiveEarned: 0,
        message: `Purchased ${label} for ${cost} coins.`,
      },
    },
  };
}
