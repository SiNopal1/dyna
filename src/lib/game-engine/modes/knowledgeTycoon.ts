import type { Difficulty } from "../gameConfig";
import type {
  KnowledgeTycoonState,
  ModeOutcome,
  TycoonAssetKey,
  TycoonBoardroomEvent,
  TycoonContract,
  TycoonMarketPhase,
  TycoonRivalProfile,
  TycoonSynergyKey,
  TycoonTier,
} from "./types";

export const TYCOON_ASSET_ORDER: readonly TycoonAssetKey[] = [
  "RESEARCH_LAB",
  "DATA_CENTER",
  "VENTURE_FUND",
  "MEDIA_AGENCY",
  "RISK_DESK",
  "SYNERGY_HUB",
] as const;

export const TYCOON_ASSETS: Record<
  TycoonAssetKey,
  {
    key: TycoonAssetKey;
    name: string;
    shortName: string;
    category: "Active" | "Dividend" | "Compound" | "Streak" | "Hedge" | "Combo";
    description: string;
    costs: readonly [number, number, number];
    maxLevel: 3;
  }
> = {
  RESEARCH_LAB: {
    key: "RESEARCH_LAB",
    name: "Research Lab",
    shortName: "Research",
    category: "Active",
    description: "+25%/50%/75% answer coins & +30% on HARD",
    costs: [140, 280, 460],
    maxLevel: 3,
  },
  DATA_CENTER: {
    key: "DATA_CENTER",
    name: "Data Center",
    shortName: "Data Ctr",
    category: "Dividend",
    description: "+65c / +145c / +240c per-turn dividend",
    costs: [140, 260, 420],
    maxLevel: 3,
  },
  VENTURE_FUND: {
    key: "VENTURE_FUND",
    name: "Venture Fund",
    shortName: "Venture",
    category: "Compound",
    description: "+10%/15%/20% cash interest/turn (cap 180/280/400c)",
    costs: [150, 300, 480],
    maxLevel: 3,
  },
  MEDIA_AGENCY: {
    key: "MEDIA_AGENCY",
    name: "Media Agency",
    shortName: "Media",
    category: "Streak",
    description: "+25%/50%/80% answer coins at 3+ streak",
    costs: [140, 280, 450],
    maxLevel: 3,
  },
  RISK_DESK: {
    key: "RISK_DESK",
    name: "Risk Desk",
    shortName: "Risk Desk",
    category: "Hedge",
    description: "Shield on cooldown +35/75/120c/turn (2x in Bear)",
    costs: [130, 250, 400],
    maxLevel: 3,
  },
  SYNERGY_HUB: {
    key: "SYNERGY_HUB",
    name: "Synergy Hub",
    shortName: "Synergy",
    category: "Combo",
    description: "+15%/30%/45% output boost when owning 2+ asset types",
    costs: [180, 340, 540],
    maxLevel: 3,
  },
};

export const TYCOON_MARKET_PHASES: readonly TycoonMarketPhase[] = [
  "BULL",
  "BEAR",
  "HYPE",
  "AUDIT",
  "GRANT",
] as const;

export const TYCOON_MARKET_META: Record<
  TycoonMarketPhase,
  {
    label: string;
    shortTag: string;
    effect: string;
    incomeMult: number;
    shopMult: number;
  }
> = {
  BULL: {
    label: "Bull Market",
    shortTag: "BULL +25%",
    effect: "+25% answer coins, +15% shop prices",
    incomeMult: 1.25,
    shopMult: 1.15,
  },
  BEAR: {
    label: "Tech Winter",
    shortTag: "BEAR -25% SHOP",
    effect: "-20% answer coins, -25% shop discount",
    incomeMult: 0.8,
    shopMult: 0.75,
  },
  HYPE: {
    label: "AI Hype Wave",
    shortTag: "HYPE +45% FAST/HARD",
    effect: "+45% coins on HARD or fast (<=5s) answers",
    incomeMult: 1.0,
    shopMult: 1.0,
  },
  AUDIT: {
    label: "Audit Quarter",
    shortTag: "AUDIT 6% UPKEEP",
    effect: "6% net-worth upkeep at quarter end (half w/ Risk Desk)",
    incomeMult: 1.0,
    shopMult: 1.0,
  },
  GRANT: {
    label: "Grant Season",
    shortTag: "GRANT -40% 1x",
    effect: "40% off 1 upgrade on your cheapest asset",
    incomeMult: 1.0,
    shopMult: 1.0,
  },
};

export const TYCOON_SYNERGY_META: Record<
  TycoonSynergyKey,
  { name: string; description: string }
> = {
  COMPOUND_ENGINE: {
    name: "Compounding Engine",
    description: "Data Center dividends are added before Venture Fund interest.",
  },
  VIRAL_UNICORN: {
    name: "Viral Unicorn",
    description: "Fast answers (<=6s) earn +20% bonus answer coins.",
  },
  CRISIS_PROFITEER: {
    name: "Crisis Profiteer",
    description: "Venture Fund interest still pays out on wrong answers.",
  },
};

export const TYCOON_TIER_META: Record<TycoonTier, { label: string }> = {
  GARAGE: { label: "Garage" },
  SEED: { label: "Seed" },
  SERIES_A: { label: "Series A" },
  SERIES_B: { label: "Series B" },
  UNICORN: { label: "Unicorn" },
};

export const TYCOON_DISRUPT_COST = 220;
export const TYCOON_DISRUPT_COOLDOWN = 3;

const RIVAL_PROFILES: readonly { profile: TycoonRivalProfile; name: string }[] = [
  { profile: "STEADY_CORP", name: "SteadyCorp" },
  { profile: "BLITZ_VENTURES", name: "BlitzVentures" },
  { profile: "APEX_SYNDICATE", name: "Apex Syndicate" },
];

export interface KnowledgeTycoonAnswerInput {
  isCorrect: boolean;
  isPartial: boolean;
  pointsAwarded: number;
  newStreak: number;
  difficulty: Difficulty | null;
  responseTimeMs: number;
}

export function computeActiveSynergies(
  assets: Record<TycoonAssetKey, number>,
): TycoonSynergyKey[] {
  const result: TycoonSynergyKey[] = [];
  if (assets.VENTURE_FUND >= 1 && assets.DATA_CENTER >= 1) {
    result.push("COMPOUND_ENGINE");
  }
  if (assets.MEDIA_AGENCY >= 1 && assets.RESEARCH_LAB >= 1) {
    result.push("VIRAL_UNICORN");
  }
  if (assets.RISK_DESK >= 1 && assets.VENTURE_FUND >= 1) {
    result.push("CRISIS_PROFITEER");
  }
  return result;
}

export function computeTycoonTier(netWorth: number, targetCoins: number): TycoonTier {
  const ratio = netWorth / Math.max(1, targetCoins);
  if (ratio >= 1) return "UNICORN";
  if (ratio >= 0.75) return "SERIES_B";
  if (ratio >= 0.45) return "SERIES_A";
  if (ratio >= 0.2) return "SEED";
  return "GARAGE";
}

function pickNextMarketPhase(
  current: TycoonMarketPhase,
  seed: number,
  quarterIdx: number,
): TycoonMarketPhase {
  const idx = TYCOON_MARKET_PHASES.indexOf(current);
  const step = 1 + ((Math.abs(seed) + quarterIdx) % 4);
  return TYCOON_MARKET_PHASES[(idx + step) % TYCOON_MARKET_PHASES.length];
}

function buildContractOffers(seed: number, turnCount: number): TycoonContract[] {
  const catalog: Array<Omit<TycoonContract, "id" | "progress">> = [
    {
      type: "SPEED_STREAK",
      title: "Speed Contractor",
      description: "Answer 2 questions in a row under 7s",
      target: 2,
      rewardCoins: 240,
      rewardAsset: null,
      rewardLabel: "+240c",
    },
    {
      type: "HARD_SOLVE",
      title: "Deep Tech Contract",
      description: "Answer 1 HARD question correctly",
      target: 1,
      rewardCoins: 160,
      rewardAsset: "RESEARCH_LAB",
      rewardLabel: "+160c & +1 Research Lab",
    },
    {
      type: "CLEAN_STREAK",
      title: "Zero Defect SLA",
      description: "Get 3 correct answers in a row",
      target: 3,
      rewardCoins: 220,
      rewardAsset: null,
      rewardLabel: "+220c & Risk Shield",
    },
    {
      type: "NO_SPEND",
      title: "Bootstrap Challenge",
      description: "Skip buying assets for 2 turns",
      target: 2,
      rewardCoins: 240,
      rewardAsset: null,
      rewardLabel: "+240c Cash Grant",
    },
  ];

  const firstIdx = Math.abs(seed + turnCount) % catalog.length;
  const secondIdx = (firstIdx + 1 + (Math.abs(seed) % 3)) % catalog.length;

  return [firstIdx, secondIdx].map((idx, slot) => ({
    ...catalog[idx],
    id: `${catalog[idx].type}_${turnCount}_${slot}`,
    progress: 0,
  }));
}

function buildBoardroomEvent(
  turnCount: number,
  seed: number,
  assets: Record<TycoonAssetKey, number>,
): TycoonBoardroomEvent {
  const keys: Array<TycoonBoardroomEvent["key"]> = [
    "ANGEL_PITCH",
    "ALL_IN_RD",
    "HOSTILE_MERGER",
    "MARKET_INSIDER",
  ];
  const quarter = Math.max(1, Math.floor(turnCount / 3));
  let key = keys[(quarter - 1 + Math.abs(seed)) % keys.length];

  if (key === "ANGEL_PITCH") {
    return {
      id: `evt_${turnCount}_ANGEL`,
      key,
      title: "Angel Investor Pitch",
      description: "An angel syndicate wants equity in your Knowledge Empire.",
      choices: [
        {
          id: "ACCEPT_ANGEL",
          label: "Take +260c Cash",
          detail: "-20% answer coins for next 3 turns",
          tone: "amber",
        },
        {
          id: "REJECT_ANGEL",
          label: "Hold Equity",
          detail: "+8% final Net Worth bonus at IPO",
          tone: "emerald",
        },
      ],
    };
  }

  if (key === "ALL_IN_RD") {
    return {
      id: `evt_${turnCount}_RD`,
      key,
      title: "All-In R&D Bet",
      description: "Back a moonshot sprint on your very next question.",
      choices: [
        {
          id: "TAKE_RD_BET",
          label: "Stake 150c",
          detail: "Win +360c if next answer is correct",
          cost: 150,
          tone: "brand",
        },
        {
          id: "PLAY_SAFE",
          label: "Advise Safely",
          detail: "Collect +80c consulting fee",
          tone: "neutral",
        },
      ],
    };
  }

  if (key === "HOSTILE_MERGER") {
    const upgradeTargets = TYCOON_ASSET_ORDER.filter(
      (k) => assets[k] < 3 && TYCOON_ASSET_ORDER.some((d) => d !== k && assets[d] > 0),
    ).slice(0, 2);
    if (upgradeTargets.length === 0) {
      key = "MARKET_INSIDER";
    } else {
      return {
        id: `evt_${turnCount}_MERGER`,
        key,
        title: "Hostile Merger",
        description: "Consolidate 1 asset level to boost a core division by +1 level & +120c.",
        choices: [
          ...upgradeTargets.map((targetKey) => ({
            id: `MERGE_${targetKey}`,
            label: `+1 ${TYCOON_ASSETS[targetKey].shortName} & +120c`,
            detail: "Sacrifice 1 level from another asset",
            tone: "brand" as const,
          })),
          {
            id: "DECLINE_MERGER",
            label: "Keep Structure",
            detail: "Gain +90c efficiency rebate",
            tone: "neutral",
          },
        ],
      };
    }
  }

  return {
    id: `evt_${turnCount}_INSIDER`,
    key: "MARKET_INSIDER",
    title: "Market Insider Briefing",
    description: "Preview the upcoming quarter cycle early and shore up defenses.",
    choices: [
      {
        id: "BUY_INTEL",
        label: "Buy Intel (80c)",
        detail: "Reveal next phase, Risk Shield & +1 Contract step",
        cost: 80,
        tone: "amber",
      },
      {
        id: "SKIP_INTEL",
        label: "Pass",
        detail: "Keep cash & earn +60c interest",
        tone: "neutral",
      },
    ],
  };
}

export function getGrantDiscountAssetKey(state: KnowledgeTycoonState): TycoonAssetKey | null {
  if (state.market.phase !== "GRANT" || state.market.grantDiscountUsed) {
    return null;
  }

  const ownedUpgradeable = TYCOON_ASSET_ORDER.filter(
    (k) => state.assets[k] >= 1 && state.assets[k] < 3,
  );
  const candidates =
    ownedUpgradeable.length > 0
      ? ownedUpgradeable
      : TYCOON_ASSET_ORDER.filter((k) => state.assets[k] < 3);

  if (candidates.length === 0) return null;

  let bestKey = candidates[0];
  let bestCost = TYCOON_ASSETS[bestKey].costs[state.assets[bestKey]];
  for (const key of candidates.slice(1)) {
    const c = TYCOON_ASSETS[key].costs[state.assets[key]];
    if (c < bestCost) {
      bestCost = c;
      bestKey = key;
    }
  }
  return bestKey;
}

export function getTycoonAssetCost(
  state: KnowledgeTycoonState,
  assetKey: TycoonAssetKey,
): number | null {
  const level = state.assets[assetKey];
  if (level >= TYCOON_ASSETS[assetKey].maxLevel) return null;

  const baseCost = TYCOON_ASSETS[assetKey].costs[level];
  const shopMult = TYCOON_MARKET_META[state.market.phase].shopMult;
  const grantTarget = getGrantDiscountAssetKey(state);
  const grantMult = grantTarget === assetKey ? 0.6 : 1.0;

  return Math.max(25, Math.round((baseCost * shopMult * grantMult) / 5) * 5);
}

export function initKnowledgeTycoonState(
  totalQuestions: number,
  seed = 1,
): KnowledgeTycoonState {
  const safeTotal = Math.max(1, totalQuestions);
  const safeSeed = Math.abs(Math.floor(seed)) || 1;
  const targetCoins = Math.max(1500, safeTotal * 290);
  const rivalMeta = RIVAL_PROFILES[safeSeed % RIVAL_PROFILES.length];

  return {
    version: 2,
    seed: safeSeed,
    coins: 200,
    investedValue: 0,
    netWorth: 200,
    targetCoins,
    turnCount: 0,
    totalQuestions: safeTotal,
    tier: "GARAGE",
    assets: {
      RESEARCH_LAB: 0,
      DATA_CENTER: 0,
      VENTURE_FUND: 0,
      MEDIA_AGENCY: 0,
      RISK_DESK: 0,
      SYNERGY_HUB: 0,
    },
    activeSynergies: [],
    market: {
      phase: "BULL",
      turnsLeft: 3,
      nextPhase: pickNextMarketPhase("BULL", safeSeed, 0),
      grantDiscountUsed: false,
    },
    rival: {
      profile: rivalMeta.profile,
      name: rivalMeta.name,
      netWorth: 200,
      lastDelta: 0,
      disruptCooldown: 0,
    },
    activeContract: null,
    contractOffers: buildContractOffers(safeSeed, 0),
    pendingEvent: null,
    effects: {
      angelCutTurns: 0,
      rdBetActive: false,
      riskShieldReady: false,
      riskShieldCooldown: 0,
      equityBonusPct: 0,
      insiderRevealed: false,
      spentThisTurn: false,
    },
    lastBreakdown: null,
    lastEvent: null,
    outcome: "PLAYING",
  };
}

export function applyKnowledgeTycoonAnswer(
  state: KnowledgeTycoonState,
  input: KnowledgeTycoonAnswerInput,
  isLastQuestion: boolean,
): KnowledgeTycoonState {
  if (state.outcome !== "PLAYING") return state;

  const nextTurnCount = state.turnCount + 1;
  const sprintWindow = state.totalQuestions >= 10 ? 3 : 2;
  const isIpoSprint =
    state.totalQuestions >= 4 && state.totalQuestions - nextTurnCount < sprintWindow;
  const sprintPassiveMult = isIpoSprint ? 1.25 : 1.0;

  let coins = state.coins;
  const assets = { ...state.assets };
  const effects = { ...state.effects };
  const activeSynergies = computeActiveSynergies(assets);
  const distinctOwned = TYCOON_ASSET_ORDER.filter((k) => assets[k] >= 1).length;
  const hubActive = assets.SYNERGY_HUB >= 1 && distinctOwned >= 2;
  const hubMult = hubActive ? 1 + assets.SYNERGY_HUB * 0.15 : 1.0;

  let answerCoins = 0;
  let dividendCoins = 0;
  let interestCoins = 0;
  let contractBonus = 0;
  let eventDelta = 0;
  let penaltyOrTax = 0;
  let shielded = false;

  if (input.isCorrect || input.isPartial) {
    const baseTurnCoins = Math.min(240, Math.round(input.pointsAwarded * 0.75));
    let bonusPct = assets.RESEARCH_LAB * 0.25;

    if (input.difficulty === "HARD" && assets.RESEARCH_LAB >= 1) {
      bonusPct += 0.3;
    }
    if (assets.MEDIA_AGENCY >= 1 && input.newStreak >= 3) {
      bonusPct += [0, 0.25, 0.5, 0.8][assets.MEDIA_AGENCY];
    }
    if (state.market.phase === "BULL") {
      bonusPct += 0.25;
    } else if (state.market.phase === "BEAR") {
      bonusPct -= 0.2;
    } else if (
      state.market.phase === "HYPE" &&
      (input.difficulty === "HARD" || input.responseTimeMs <= 5000)
    ) {
      bonusPct += 0.45;
    }
    if (
      activeSynergies.includes("VIRAL_UNICORN") &&
      input.isCorrect &&
      input.responseTimeMs <= 6000
    ) {
      bonusPct += 0.2;
    }
    if (effects.angelCutTurns > 0) {
      bonusPct -= 0.2;
    }
    if (isIpoSprint) {
      bonusPct += 0.25;
    }
    if (hubActive) {
      bonusPct += assets.SYNERGY_HUB * 0.15;
    }

    const maxMult = isIpoSprint ? 3.8 : 3.2;
    const totalMult = Math.max(0.5, Math.min(maxMult, 1.0 + bonusPct));
    answerCoins = Math.round(baseTurnCoins * totalMult);
    coins += answerCoins;
  } else if (effects.riskShieldReady) {
    shielded = true;
    effects.riskShieldReady = false;
    effects.riskShieldCooldown =
      assets.RISK_DESK > 0
        ? Math.max(1, 3 - Math.min(2, assets.RISK_DESK - 1))
        : 0;
  } else {
    const cashRate = isIpoSprint ? 0.1 : 0.08;
    const nwFloor = (coins + state.investedValue) * 0.04;
    const wrongPenalty = Math.min(
      coins,
      Math.round(Math.max(coins * cashRate, nwFloor)),
    );
    coins = Math.max(0, coins - wrongPenalty);
    penaltyOrTax += wrongPenalty;
  }

  if (effects.rdBetActive) {
    if (input.isCorrect) {
      eventDelta = 360;
      coins += 360;
    }
    effects.rdBetActive = false;
  }

  const dcDividend = [0, 65, 145, 240][assets.DATA_CENTER];
  const riskDividend =
    [0, 35, 75, 120][assets.RISK_DESK] * (state.market.phase === "BEAR" ? 2 : 1);
  dividendCoins = Math.round((dcDividend + riskDividend) * hubMult * sprintPassiveMult);
  coins += dividendCoins;

  const interestAllowed =
    assets.VENTURE_FUND > 0 &&
    (input.isCorrect ||
      input.isPartial ||
      activeSynergies.includes("CRISIS_PROFITEER"));
  if (interestAllowed) {
    const rate = [0, 0.1, 0.15, 0.2][assets.VENTURE_FUND] * hubMult;
    const cap = [0, 180, 280, 400][assets.VENTURE_FUND];
    const compoundBase = activeSynergies.includes("COMPOUND_ENGINE")
      ? coins
      : Math.max(0, coins - dividendCoins);
    interestCoins = Math.min(cap, Math.round(compoundBase * rate));
    coins += interestCoins;
  }

  if (state.market.phase === "AUDIT" && state.market.turnsLeft === 1) {
    const auditRate = assets.RISK_DESK >= 1 ? 0.03 : 0.06;
    const auditTax = Math.min(
      Math.round(coins * 0.5),
      Math.round((coins + state.investedValue) * auditRate),
    );
    coins = Math.max(0, coins - auditTax);
    penaltyOrTax += auditTax;
  }

  let activeContract = state.activeContract ? { ...state.activeContract } : null;
  let contractOffers = state.contractOffers;
  let contractCompletedTitle: string | null = null;

  if (activeContract) {
    if (activeContract.type === "SPEED_STREAK") {
      activeContract.progress =
        input.isCorrect && input.responseTimeMs <= 7000
          ? activeContract.progress + 1
          : 0;
    } else if (activeContract.type === "HARD_SOLVE") {
      if (input.isCorrect && input.difficulty === "HARD") {
        activeContract.progress += 1;
      }
    } else if (activeContract.type === "CLEAN_STREAK") {
      activeContract.progress = input.isCorrect ? activeContract.progress + 1 : 0;
    } else if (activeContract.type === "NO_SPEND") {
      activeContract.progress = !effects.spentThisTurn
        ? activeContract.progress + 1
        : 0;
    }

    if (activeContract.progress >= activeContract.target) {
      contractBonus = activeContract.rewardCoins;
      if (activeContract.rewardAsset) {
        if (assets[activeContract.rewardAsset] < 3) {
          assets[activeContract.rewardAsset] += 1;
        } else {
          contractBonus += 100;
        }
      }
      coins += contractBonus;
      if (activeContract.type === "CLEAN_STREAK") {
        effects.riskShieldReady = true;
        effects.riskShieldCooldown = 0;
      }
      contractCompletedTitle = activeContract.title;
      activeContract = null;
      contractOffers = buildContractOffers(state.seed, nextTurnCount);
    }
  }

  // Rival AI valuation growth
  const baseRivalStep = Math.round(
    ((state.targetCoins - 200) / Math.max(1, state.totalQuestions)) * 0.9,
  );
  let rivalMult = 1.0;
  if (state.rival.profile === "STEADY_CORP") {
    rivalMult = state.market.phase === "BEAR" ? 1.04 : 1.0;
  } else if (state.rival.profile === "BLITZ_VENTURES") {
    rivalMult =
      state.market.phase === "BULL" || state.market.phase === "HYPE"
        ? 1.25
        : state.market.phase === "BEAR"
          ? 0.72
          : 1.0;
  } else {
    const turnRatio = nextTurnCount / Math.max(1, state.totalQuestions);
    rivalMult = 0.78 + turnRatio * 0.44;
  }
  const rivalDelta = Math.round(
    baseRivalStep * rivalMult * (isIpoSprint ? 1.12 : 1.0),
  );
  const nextRival = {
    ...state.rival,
    netWorth: state.rival.netWorth + rivalDelta,
    lastDelta: rivalDelta,
    disruptCooldown: Math.max(0, state.rival.disruptCooldown - 1),
  };

  // Market quarter rotation
  let nextMarket = { ...state.market, turnsLeft: state.market.turnsLeft - 1 };
  if (nextMarket.turnsLeft <= 0) {
    const rotatedPhase = state.market.nextPhase;
    nextMarket = {
      phase: rotatedPhase,
      turnsLeft: 3,
      nextPhase: pickNextMarketPhase(
        rotatedPhase,
        state.seed,
        Math.floor(nextTurnCount / 3),
      ),
      grantDiscountUsed: false,
    };
    effects.insiderRevealed = false;
  }

  if (assets.RISK_DESK > 0 && !effects.riskShieldReady && !shielded) {
    effects.riskShieldCooldown = Math.max(0, effects.riskShieldCooldown - 1);
    if (effects.riskShieldCooldown === 0) {
      effects.riskShieldReady = true;
    }
  }

  effects.spentThisTurn = false;
  effects.angelCutTurns = Math.max(0, effects.angelCutTurns - 1);

  const nextSynergies = computeActiveSynergies(assets);
  let netWorth = coins + state.investedValue;

  if (isLastQuestion && effects.equityBonusPct > 0) {
    netWorth = Math.round(netWorth * (1 + effects.equityBonusPct / 100));
  }

  const outcome: ModeOutcome = isLastQuestion
    ? netWorth >= state.targetCoins && netWorth >= nextRival.netWorth
      ? "WON"
      : "LOST"
    : "PLAYING";

  const pendingEvent =
    outcome === "PLAYING" && nextTurnCount % 3 === 0 && !isLastQuestion
      ? buildBoardroomEvent(nextTurnCount, state.seed, assets)
      : null;

  const totalDelta = coins - state.coins;
  let lastEvent: KnowledgeTycoonState["lastEvent"];
  if (contractCompletedTitle) {
    lastEvent = {
      type: "CONTRACT",
      coinsDelta: totalDelta,
      message: `Contract "${contractCompletedTitle}" complete! +${contractBonus}c bonus.`,
    };
  } else if (shielded) {
    lastEvent = {
      type: "SHIELDED",
      coinsDelta: totalDelta,
      message: "Risk Desk Shield absorbed the wrong-answer penalty!",
    };
  } else if (!input.isCorrect && !input.isPartial) {
    lastEvent = {
      type: "PENALTY",
      coinsDelta: totalDelta,
      message: `Wrong answer cost -${penaltyOrTax}c.`,
    };
  } else {
    lastEvent = {
      type: "EARNED",
      coinsDelta: totalDelta,
      message: `Turn +${totalDelta}c (${answerCoins}c ans${dividendCoins > 0 ? `, +${dividendCoins}c div` : ""}${interestCoins > 0 ? `, +${interestCoins}c int` : ""}).`,
    };
  }

  return {
    ...state,
    coins,
    netWorth,
    turnCount: nextTurnCount,
    tier: computeTycoonTier(netWorth, state.targetCoins),
    assets,
    activeSynergies: nextSynergies,
    market: nextMarket,
    rival: nextRival,
    activeContract,
    contractOffers,
    pendingEvent,
    effects,
    lastBreakdown: {
      answerCoins,
      dividendCoins,
      interestCoins,
      contractBonus,
      eventDelta,
      penaltyOrTax,
      totalDelta,
      activeSynergies: nextSynergies,
      isIpoSprint,
    },
    lastEvent,
    outcome,
  };
}

export function buyTycoonAsset(
  state: KnowledgeTycoonState,
  assetKey: TycoonAssetKey,
): { ok: true; state: KnowledgeTycoonState } | { ok: false; error: string } {
  if (state.outcome !== "PLAYING") {
    return { ok: false, error: "Session is already finished" };
  }

  const cost = getTycoonAssetCost(state, assetKey);
  if (cost === null) {
    return { ok: false, error: "Asset is already at max level" };
  }
  if (state.coins < cost) {
    return { ok: false, error: "Not enough Dyna Coins" };
  }

  const nextAssets = { ...state.assets, [assetKey]: state.assets[assetKey] + 1 };
  const nextEffects = { ...state.effects, spentThisTurn: true };
  if (assetKey === "RISK_DESK" && nextAssets.RISK_DESK === 1) {
    nextEffects.riskShieldReady = true;
    nextEffects.riskShieldCooldown = 0;
  }

  const usedGrant =
    state.market.phase === "GRANT" &&
    !state.market.grantDiscountUsed &&
    getGrantDiscountAssetKey(state) === assetKey;

  const nextCoins = state.coins - cost;
  const nextInvested = state.investedValue + cost;
  const netWorth = nextCoins + nextInvested;
  const nextSynergies = computeActiveSynergies(nextAssets);

  return {
    ok: true,
    state: {
      ...state,
      coins: nextCoins,
      investedValue: nextInvested,
      netWorth,
      tier: computeTycoonTier(netWorth, state.targetCoins),
      assets: nextAssets,
      activeSynergies: nextSynergies,
      market: {
        ...state.market,
        grantDiscountUsed: state.market.grantDiscountUsed || usedGrant,
      },
      effects: nextEffects,
      lastEvent: {
        type: "ASSET",
        coinsDelta: -cost,
        message: `Upgraded ${TYCOON_ASSETS[assetKey].name} to Lv.${nextAssets[assetKey]} for ${cost}c.`,
      },
    },
  };
}

export function resolveTycoonEvent(
  state: KnowledgeTycoonState,
  choiceId: string,
): { ok: true; state: KnowledgeTycoonState } | { ok: false; error: string } {
  if (state.outcome !== "PLAYING") {
    return { ok: false, error: "Session is already finished" };
  }
  if (!state.pendingEvent) {
    return { ok: false, error: "No pending boardroom event" };
  }

  const choice = state.pendingEvent.choices.find((c) => c.id === choiceId);
  if (!choice) {
    return { ok: false, error: "Invalid boardroom choice" };
  }

  let coins = state.coins;
  const investedValue = state.investedValue;
  const assets = { ...state.assets };
  const effects = { ...state.effects };
  let activeContract = state.activeContract ? { ...state.activeContract } : null;
  let message = "";
  let delta = 0;

  if (choiceId === "ACCEPT_ANGEL") {
    coins += 260;
    delta = 260;
    effects.angelCutTurns = 3;
    message = "Angel Pitch accepted: +260c cash, -20% answer income for 3 turns.";
  } else if (choiceId === "REJECT_ANGEL") {
    effects.equityBonusPct += 8;
    message = "Held equity: +8% final Net Worth boost at IPO.";
  } else if (choiceId === "TAKE_RD_BET") {
    if (coins < 150) return { ok: false, error: "Not enough Dyna Coins (need 150c)" };
    coins -= 150;
    delta = -150;
    effects.rdBetActive = true;
    message = "Staked 150c on R&D Bet: answer next question right for +360c!";
  } else if (choiceId === "PLAY_SAFE") {
    coins += 80;
    delta = 80;
    message = "Collected +80c consulting fee.";
  } else if (choiceId.startsWith("MERGE_")) {
    const targetKey = choiceId.replace("MERGE_", "") as TycoonAssetKey;
    if (!(targetKey in assets)) return { ok: false, error: "Invalid merger target" };
    const donor = TYCOON_ASSET_ORDER.find((k) => k !== targetKey && assets[k] > 0);
    if (donor) {
      assets[donor] -= 1;
    }
    assets[targetKey] = Math.min(3, assets[targetKey] + 1);
    coins += 120;
    delta = 120;
    message = donor
      ? `Merger complete: ${TYCOON_ASSETS[targetKey].shortName} Lv.${assets[targetKey]} & +120c!`
      : `Boosted ${TYCOON_ASSETS[targetKey].shortName} to Lv.${assets[targetKey]} & +120c!`;
  } else if (choiceId === "DECLINE_MERGER") {
    coins += 90;
    delta = 90;
    message = "Kept current structure (+90c rebate).";
  } else if (choiceId === "BUY_INTEL") {
    if (coins < 80) return { ok: false, error: "Not enough Dyna Coins (need 80c)" };
    coins -= 80;
    delta = -80;
    effects.insiderRevealed = true;
    effects.riskShieldReady = true;
    effects.riskShieldCooldown = 0;
    if (activeContract && activeContract.target > 1) {
      activeContract = {
        ...activeContract,
        progress: Math.min(activeContract.target - 1, activeContract.progress + 1),
      };
    }
    message = `Insider Intel: Next market is ${TYCOON_MARKET_META[state.market.nextPhase].label} + Risk Shield ready!`;
  } else if (choiceId === "SKIP_INTEL") {
    coins += 60;
    delta = 60;
    message = "Skipped intel (+60c cash reserve interest).";
  } else {
    return { ok: false, error: "Unsupported boardroom choice" };
  }

  const netWorth = coins + investedValue;
  const activeSynergies = computeActiveSynergies(assets);

  return {
    ok: true,
    state: {
      ...state,
      coins,
      investedValue,
      netWorth,
      tier: computeTycoonTier(netWorth, state.targetCoins),
      assets,
      activeSynergies,
      activeContract,
      pendingEvent: null,
      effects,
      lastEvent: {
        type: "EVENT",
        coinsDelta: delta,
        message,
      },
    },
  };
}

export function selectTycoonContract(
  state: KnowledgeTycoonState,
  contractId: string,
): { ok: true; state: KnowledgeTycoonState } | { ok: false; error: string } {
  if (state.outcome !== "PLAYING") {
    return { ok: false, error: "Session is already finished" };
  }
  if (state.activeContract) {
    return { ok: false, error: "Finish your active contract first" };
  }
  const chosen = state.contractOffers.find((c) => c.id === contractId);
  if (!chosen) {
    return { ok: false, error: "Contract offer not found" };
  }

  return {
    ok: true,
    state: {
      ...state,
      activeContract: { ...chosen, progress: 0 },
      contractOffers: [],
      lastEvent: {
        type: "CONTRACT",
        coinsDelta: 0,
        message: `Signed contract: ${chosen.title} (${chosen.rewardLabel}).`,
      },
    },
  };
}

export function triggerTycoonDisrupt(
  state: KnowledgeTycoonState,
): { ok: true; state: KnowledgeTycoonState } | { ok: false; error: string } {
  if (state.outcome !== "PLAYING") {
    return { ok: false, error: "Session is already finished" };
  }
  if (state.rival.disruptCooldown > 0) {
    return {
      ok: false,
      error: `Market Disrupt on cooldown (${state.rival.disruptCooldown} turns left)`,
    };
  }
  if (state.coins < TYCOON_DISRUPT_COST) {
    return { ok: false, error: `Need ${TYCOON_DISRUPT_COST}c to Market Disrupt` };
  }

  const cut = Math.min(450, Math.max(220, Math.round(state.rival.netWorth * 0.15)));
  const stolen = 100;
  const nextCoins = state.coins - TYCOON_DISRUPT_COST + stolen;
  const nextNetWorth = nextCoins + state.investedValue;

  return {
    ok: true,
    state: {
      ...state,
      coins: nextCoins,
      netWorth: nextNetWorth,
      tier: computeTycoonTier(nextNetWorth, state.targetCoins),
      rival: {
        ...state.rival,
        netWorth: Math.max(100, state.rival.netWorth - cut),
        lastDelta: -cut,
        disruptCooldown: TYCOON_DISRUPT_COOLDOWN,
      },
      lastEvent: {
        type: "DISRUPT",
        coinsDelta: stolen - TYCOON_DISRUPT_COST,
        message: `Disrupted ${state.rival.name}! Cut their valuation by -${cut}c & reclaimed +${stolen}c.`,
      },
    },
  };
}
