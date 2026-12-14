import type { Difficulty } from "../gameConfig";
import type {
  AlchemistRank,
  AlchemistState,
  ModeOutcome,
  PotionTier,
} from "./types";

export const ALCHEMIST_CATALYST_COST = 3;

export const ALCHEMIST_TIER_META: Record<
  PotionTier,
  {
    label: string;
    potionName: string;
    shortLabel: string;
  }
> = {
  MYTHIC: {
    label: "Mythic Elixir",
    potionName: "Mythic Elixir",
    shortLabel: "Mythic",
  },
  EPIC: {
    label: "Epic Draught",
    potionName: "Epic Draught",
    shortLabel: "Epic",
  },
  RARE: {
    label: "Rare Tonic",
    potionName: "Rare Tonic",
    shortLabel: "Rare",
  },
  COMMON: {
    label: "Common Vial",
    potionName: "Common Vial",
    shortLabel: "Common",
  },
  FIZZLED: {
    label: "Fizzled Smoke",
    potionName: "Fizzled Smoke",
    shortLabel: "Fizzled",
  },
};

export const ALCHEMIST_RANK_META: Record<AlchemistRank, { label: string }> = {
  APPRENTICE: { label: "Apprentice" },
  HERBALIST: { label: "Herbalist" },
  ADEPT: { label: "Adept" },
  MASTER: { label: "Master" },
  PHILOSOPHER: { label: "Philosopher" },
};

export interface AlchemistAnswerInput {
  isCorrect: boolean;
  isPartial: boolean;
  correctnessRatio: number;
  difficulty: Difficulty | null;
}

export function computeAlchemistRank(gold: number, targetGold: number): AlchemistRank {
  const ratio = gold / Math.max(1, targetGold);
  if (ratio >= 1.0) return "PHILOSOPHER";
  if (ratio >= 0.75) return "MASTER";
  if (ratio >= 0.45) return "ADEPT";
  if (ratio >= 0.2) return "HERBALIST";
  return "APPRENTICE";
}

export function classifyPotionTier(isCorrect: boolean, correctnessRatio: number): PotionTier {
  if (isCorrect) return "MYTHIC";
  if (correctnessRatio >= 0.8) return "EPIC";
  if (correctnessRatio >= 0.55) return "RARE";
  if (correctnessRatio > 0) return "COMMON";
  return "FIZZLED";
}

export function initAlchemistState(totalQuestions: number): AlchemistState {
  const safeTotal = Math.max(1, totalQuestions);
  return {
    gold: 0,
    targetGold: Math.max(500, safeTotal * 160),
    essence: 0,
    catalystActive: false,
    mythicChain: 0,
    bestMythicChain: 0,
    potionsBrewed: 0,
    totalQuestions: safeTotal,
    rank: "APPRENTICE",
    tiers: {
      MYTHIC: 0,
      EPIC: 0,
      RARE: 0,
      COMMON: 0,
      FIZZLED: 0,
    },
    lastBrew: null,
    outcome: "PLAYING",
  };
}

export function applyAlchemistAnswer(
  state: AlchemistState,
  input: AlchemistAnswerInput,
  isLastQuestion: boolean,
): AlchemistState {
  if (state.outcome !== "PLAYING") return state;

  const clampedRatio = Math.max(0, Math.min(1, input.correctnessRatio));
  const tier = classifyPotionTier(input.isCorrect, clampedRatio);
  const diffMult =
    input.difficulty === "HARD" ? 1.4 : input.difficulty === "MEDIUM" ? 1.2 : 1.0;

  let mythicChain = 0;
  let exactBonusGold = 0;
  let goldEarned = 0;
  let essenceGained = 0;

  if (tier === "MYTHIC") {
    mythicChain = state.mythicChain + 1;
    const chainBonusPct = Math.min(0.75, (mythicChain - 1) * 0.15);
    const baseGold = Math.round(220 * diffMult * (1 + chainBonusPct));
    exactBonusGold = Math.round(110 * diffMult * (1 + chainBonusPct));
    goldEarned = baseGold + exactBonusGold;
    essenceGained = 3;
  } else if (tier === "EPIC") {
    goldEarned = Math.round(180 * clampedRatio * diffMult);
    essenceGained = 2;
  } else if (tier === "RARE") {
    goldEarned = Math.round(150 * clampedRatio * diffMult);
    essenceGained = 1;
  } else if (tier === "COMMON") {
    goldEarned = Math.round(120 * clampedRatio * diffMult);
    essenceGained = 0;
  }

  const catalystUsed = state.catalystActive;
  if (catalystUsed) {
    if (tier === "FIZZLED") {
      goldEarned = 30;
    } else {
      goldEarned *= 2;
      exactBonusGold *= 2;
    }
  }

  const nextGold = state.gold + goldEarned;
  const nextEssence = state.essence + essenceGained;
  const nextBestMythicChain = Math.max(state.bestMythicChain, mythicChain);
  const nextPotionsBrewed = state.potionsBrewed + 1;
  const nextTiers: Record<PotionTier, number> = {
    ...state.tiers,
    [tier]: (state.tiers[tier] ?? 0) + 1,
  };
  const nextRank = computeAlchemistRank(nextGold, state.targetGold);
  const accuracyPct = Math.round((tier === "MYTHIC" ? 1 : clampedRatio) * 100);
  const potionName = ALCHEMIST_TIER_META[tier].potionName;

  let message: string;
  if (tier === "MYTHIC") {
    message = `Exact resonance! Brewed a ${potionName} for +${goldEarned}g (includes +${exactBonusGold}g Exact Bonus)${
      mythicChain > 1 ? ` · ${mythicChain}x Mythic Chain!` : "!"
    }`;
  } else if (tier === "FIZZLED") {
    message = catalystUsed
      ? "Cauldron fizzled, but Catalyst salvaged +30g!"
      : "The cauldron fizzled into colorful smoke! Adjust your ratios and brew again.";
  } else {
    message = `Brewed a ${potionName} (${accuracyPct}% precision) for +${goldEarned}g${
      essenceGained > 0 ? ` and +${essenceGained} Essence` : ""
    }.`;
  }

  const outcome: ModeOutcome = isLastQuestion
    ? nextGold >= state.targetGold
      ? "WON"
      : "LOST"
    : "PLAYING";

  return {
    ...state,
    gold: nextGold,
    essence: nextEssence,
    catalystActive: false,
    mythicChain,
    bestMythicChain: nextBestMythicChain,
    potionsBrewed: nextPotionsBrewed,
    rank: nextRank,
    tiers: nextTiers,
    lastBrew: {
      tier,
      potionName,
      accuracyPct,
      goldEarned,
      exactBonusGold,
      essenceGained,
      catalystUsed,
      message,
    },
    outcome,
  };
}

export function activateAlchemistCatalyst(
  state: AlchemistState,
): { ok: true; state: AlchemistState } | { ok: false; error: string } {
  if (state.outcome !== "PLAYING") {
    return { ok: false, error: "Session is already finished" };
  }
  if (state.catalystActive) {
    return { ok: false, error: "Catalyst is already primed for this brew" };
  }
  if (state.essence < ALCHEMIST_CATALYST_COST) {
    return {
      ok: false,
      error: `Need ${ALCHEMIST_CATALYST_COST} Essence to activate Catalyst`,
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      essence: state.essence - ALCHEMIST_CATALYST_COST,
      catalystActive: true,
    },
  };
}
