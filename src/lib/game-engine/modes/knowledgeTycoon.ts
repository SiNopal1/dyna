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
    description: "+0.4x answer coins/lv & +50% on HARD questions",
    costs: [140, 320, 620],
    maxLevel: 3,
  },
  DATA_CENTER: {
    key: "DATA_CENTER",
    name: "Data Center",
    shortName: "Data Ctr",
    category: "Dividend",
    description: "+70c per-turn dividend/lv (anti-AFK)",
    costs: [160, 360, 680],
    maxLevel: 3,
  },
  VENTURE_FUND: {
    key: "VENTURE_FUND",
    name: "Venture Fund",
    shortName: "Venture",
    category: "Compound",
    description: "+12%/18%/25% cash interest per turn (max 450c)",
    costs: [180, 400, 740],
    maxLevel: 3,
  },
  MEDIA_AGENCY: {
    key: "MEDIA_AGENCY",
    name: "Media Agency",
    shortName: "Media",
    category: "Streak",
    description: "1.3x/1.6x/2.0x answer coins at 3+ streak",
    costs: [170, 380, 700],
    maxLevel: 3,
  },
  RISK_DESK: {
    key: "RISK_DESK",
    name: "Risk Desk",
    shortName: "Risk Desk",
    category: "Hedge",
    description: "Shields penalty on cooldown +150c/lv in Bear",
    costs: [150, 340, 640],
    maxLevel: 3,
  },
  SYNERGY_HUB: {
    key: "SYNERGY_HUB",
    name: "Synergy Hub",
    shortName: "Synergy",
    category: "Combo",
    description: "+20%/lv boost to all Lv.2+ assets",
    costs: [240, 520, 900],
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
    shortTag: "BULL +40%",
    effect: "+40% answer coins, +25% shop prices",
    incomeMult: 1.4,
    shopMult: 1.25,
  },
  BEAR: {
    label: "Tech Winter",
    shortTag: "BEAR -35% SHOP",
    effect: "-25% answer coins, -35% shop discount",
    incomeMult: 0.75,
    shopMult: 0.65,
  },
  HYPE: {
    label: "AI Hype Wave",
    shortTag: "HYPE 2x HARD/FAST",
    effect: "2x coins on HARD or fast (<5s) answers",
    incomeMult: 1.0,
    shopMult: 1.0,
  },
  AUDIT: {
    label: "Audit Quarter",
    shortTag: "AUDIT 10% TAX",
    effect: "10% cash upkeep tax at end of quarter",
    incomeMult: 1.0,
    shopMult: 1.0,
  },
  GRANT: {
    label: "Grant Season",
    shortTag: "GRANT -50% 1x",
    effect: "50% off 1 upgrade on your cheapest asset",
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
    description: "Fast answers (<=6s) earn +25% bonus answer coins.",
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

export const TYCOON_DISRUPT_COST = 300;
export const TYCOON_DISRUPT_COOLDOWN = 4;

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
      rewardCoins: 400,
      rewardAsset: null,
      rewardLabel: "+400c",
    },
    {
      type: "HARD_SOLVE",
      title: "Deep Tech Contract",
      description: "Answer 1 HARD question correctly",
      target: 1,
      rewardCoins: 250,
      rewardAsset: "RESEARCH_LAB",
      rewardLabel: "+250c & +1 Research Lab",
    },
    {
      type: "CLEAN_STREAK",
      title: "Zero Defect SLA",
      description: "Get 3 correct answers in a row",
      target: 3,
      rewardCoins: 350,
      rewardAsset: null,
      rewardLabel: "+350c & Risk Shield",
    },
    {
      type: "NO_SPEND",
      title: "Bootstrap Challenge",
      description: "Skip buying assets for 2 turns",
      target: 2,
      rewardCoins: 320,
      rewardAsset: null,
      rewardLabel: "+320c Cash Grant",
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
          label: "Take +450c Cash",
          detail: "-20% answer coins for next 3 turns",
          tone: "amber",
        },
        {
          id: "REJECT_ANGEL",
          label: "Hold Equity",
          detail: "+10% final Net Worth bonus at IPO",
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
          label: "Stake 200c",
          detail: "Win +700c if next answer is correct",
          cost: 200,
          tone: "brand",
        },
        {
          id: "PLAY_SAFE",
          label: "Advise Safely",
          detail: "Collect +50c consulting fee",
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
        description: "Consolidate 1 asset level to surge a core division by +2 levels.",
        choices: [
          ...upgradeTargets.map((targetKey) => ({
            id: `MERGE_${targetKey}`,
            label: `+2 ${TYCOON_ASSETS[targetKey].shortName}`,
            detail: "Sacrifice 1 level from another asset",
            tone: "brand" as const,
          })),
          {
            id: "DECLINE_MERGER",
            label: "Keep Structure",
            detail: "Gain +60c efficiency rebate",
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
        label: "Buy Intel (150c)",
        detail: "Reveal next Market Phase + 1 Risk Shield",
        cost: 150,
        tone: "amber",
      },
      {
        id: "SKIP_INTEL",
        label: "Pass",
        detail: "Keep cash & earn +40c interest",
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
  const grantMult = grantTarget === assetKey ? 0.5 : 1.0;

  return Math.max(25, Math.round((baseCost * shopMult * grantMult) / 5) * 5);
}

export function initKnowledgeTycoonState(
  totalQuestions: number,
  seed = 1,
): KnowledgeTycoonState {
  const safeTotal = Math.max(1, totalQuestions);
  const safeSeed = Math.abs(Math.floor(seed)) || 1;
  const targetCoins = Math.max(1800, safeTotal * 360);
  const rivalMeta = RIVAL_PROFILES[safeSeed % RIVAL_PROFILES.length];

  return {
    version: 2,
    seed: safeSeed,
    coins: 150,
    investedValue: 0,
    netWorth: 150,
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
      netWorth: 150,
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
  const isIpoSprint = state.totalQuestions - nextTurnCount < 3;
  const ipoMult = isIpoSprint ? 1.5 : 1.0;

  let coins = state.coins;
  const assets = { ...state.assets };
  const effects = { ...state.effects };
  const activeSynergies = computeActiveSynergies(assets);
  const synergyBoost = 1 + assets.SYNERGY_HUB * 0.2;

  let answerCoins = 0;
  let dividendCoins = 0;
  let interestCoins = 0;
  let contractBonus = 0;
  let eventDelta = 0;
  let penaltyOrTax = 0;
  let shielded = false;

  if (input.isCorrect || input.isPartial) {
    const labBonus =
      assets.RESEARCH_LAB * 0.4 * (assets.RESEARCH_LAB >= 2 ? synergyBoost : 1);
    const researchMult = 1 + labBonus;
    const hardMult =
      input.difficulty === "HARD" && assets.RESEARCH_LAB >= 1 ? 1.5 : 1.0;

    let mediaMult = 1.0;
    if (assets.MEDIA_AGENCY >= 1 && input.newStreak >= 3) {
      const mediaBase = [0, 0.3, 0.6, 1.0][assets.MEDIA_AGENCY];
      mediaMult = 1 + mediaBase * (assets.MEDIA_AGENCY >= 2 ? synergyBoost : 1);
    }

    const marketIncomeMult = TYCOON_MARKET_META[state.market.phase].incomeMult;
    const hypeMult =
      state.market.phase === "HYPE" &&
      (input.difficulty === "HARD" || input.responseTimeMs <= 5000)
        ? 2.0
        : 1.0;
    const viralMult =
      activeSynergies.includes("VIRAL_UNICORN") &&
      input.isCorrect &&
      input.responseTimeMs <= 6000
        ? 1.25
        : 1.0;
    const angelMult = effects.angelCutTurns > 0 ? 0.8 : 1.0;

    answerCoins = Math.round(
      input.pointsAwarded *
        researchMult *
        hardMult *
        mediaMult *
        marketIncomeMult *
        hypeMult *
        viralMult *
        angelMult *
        ipoMult,
    );
    coins += answerCoins;
  } else if (effects.riskShieldReady) {
    shielded = true;
    effects.riskShieldReady = false;
    effects.riskShieldCooldown =
      assets.RISK_DESK > 0
        ? Math.max(1, 3 - Math.min(2, assets.RISK_DESK - 1))
        : 0;
  } else {
    const penaltyPct = isIpoSprint ? 0.15 : 0.1;
    const wrongPenalty = Math.round(coins * penaltyPct);
    coins = Math.max(0, coins - wrongPenalty);
    penaltyOrTax += wrongPenalty;
  }

  if (effects.rdBetActive) {
    if (input.isCorrect) {
      eventDelta = 700;
      coins += 700;
    }
    effects.rdBetActive = false;
  }

  const dcDividend =
    assets.DATA_CENTER * 70 * (assets.DATA_CENTER >= 2 ? synergyBoost : 1);
  const bearHedge =
    state.market.phase === "BEAR"
      ? assets.RISK_DESK * 150 * (assets.RISK_DESK >= 2 ? synergyBoost : 1)
      : 0;
  dividendCoins = Math.round((dcDividend + bearHedge) * ipoMult);
  coins += dividendCoins;

  const interestAllowed =
    assets.VENTURE_FUND > 0 &&
    (input.isCorrect ||
      input.isPartial ||
      activeSynergies.includes("CRISIS_PROFITEER"));
  if (interestAllowed) {
    const rate =
      [0, 0.12, 0.18, 0.25][assets.VENTURE_FUND] *
      (assets.VENTURE_FUND >= 2 ? synergyBoost : 1);
    const compoundBase = activeSynergies.includes("COMPOUND_ENGINE")
      ? coins
      : Math.max(0, coins - dividendCoins);
    interestCoins = Math.min(450, Math.round(compoundBase * rate));
    coins += interestCoins;
  }

  if (state.market.phase === "AUDIT" && state.market.turnsLeft === 1) {
    const auditTax = Math.round(coins * 0.1);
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
      coins += contractBonus;
      if (activeContract.rewardAsset && assets[activeContract.rewardAsset] < 3) {
        assets[activeContract.rewardAsset] += 1;
      }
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
    (state.targetCoins / Math.max(4, state.totalQuestions)) * 0.78,
  );
  let rivalMult = 1.0;
  if (state.rival.profile === "STEADY_CORP") {
    rivalMult = state.market.phase === "BEAR" ? 1.05 : 1.0;
  } else if (state.rival.profile === "BLITZ_VENTURES") {
    rivalMult =
      state.market.phase === "BULL" || state.market.phase === "HYPE"
        ? 1.45
        : state.market.phase === "BEAR"
          ? 0.55
          : 1.0;
  } else {
    const turnRatio = nextTurnCount / Math.max(1, state.totalQuestions);
    rivalMult = 0.65 + turnRatio * 0.85;
  }
  const rivalDelta = Math.round(baseRivalStep * rivalMult * (isIpoSprint ? 1.25 : 1));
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

  let outcome: ModeOutcome = "PLAYING";
  if (netWorth >= state.targetCoins && netWorth >= nextRival.netWorth) {
    outcome = "WON";
  } else if (isLastQuestion) {
    outcome =
      netWorth >= state.targetCoins || netWorth >= nextRival.netWorth ? "WON" : "LOST";
  }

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
  let investedValue = state.investedValue;
  const assets = { ...state.assets };
  const effects = { ...state.effects };
  let message = "";
  let delta = 0;

  if (choiceId === "ACCEPT_ANGEL") {
    coins += 450;
    delta = 450;
    effects.angelCutTurns = 3;
    message = "Angel Pitch accepted: +450c cash, -20% answer income for 3 turns.";
  } else if (choiceId === "REJECT_ANGEL") {
    effects.equityBonusPct += 10;
    message = "Held equity: +10% final Net Worth boost at IPO.";
  } else if (choiceId === "TAKE_RD_BET") {
    if (coins < 200) return { ok: false, error: "Not enough Dyna Coins (need 200c)" };
    coins -= 200;
    delta = -200;
    effects.rdBetActive = true;
    message = "Staked 200c on R&D Bet: answer next question right for +700c!";
  } else if (choiceId === "PLAY_SAFE") {
    coins += 50;
    delta = 50;
    message = "Collected +50c consulting fee.";
  } else if (choiceId.startsWith("MERGE_")) {
    const targetKey = choiceId.replace("MERGE_", "") as TycoonAssetKey;
    if (!(targetKey in assets)) return { ok: false, error: "Invalid merger target" };
    const donor = TYCOON_ASSET_ORDER.find((k) => k !== targetKey && assets[k] > 0);
    if (donor) {
      assets[donor] -= 1;
    }
    assets[targetKey] = Math.min(3, assets[targetKey] + 2);
    investedValue += 250;
    message = donor
      ? `Merger complete: ${TYCOON_ASSETS[targetKey].shortName} surged to Lv.${assets[targetKey]}!`
      : `Boosted ${TYCOON_ASSETS[targetKey].shortName} to Lv.${assets[targetKey]}!`;
  } else if (choiceId === "DECLINE_MERGER") {
    coins += 60;
    delta = 60;
    message = "Kept current structure (+60c rebate).";
  } else if (choiceId === "BUY_INTEL") {
    if (coins < 150) return { ok: false, error: "Not enough Dyna Coins (need 150c)" };
    coins -= 150;
    delta = -150;
    effects.insiderRevealed = true;
    effects.riskShieldReady = true;
    effects.riskShieldCooldown = 0;
    message = `Insider Intel: Next market is ${TYCOON_MARKET_META[state.market.nextPhase].label} + Risk Shield ready!`;
  } else if (choiceId === "SKIP_INTEL") {
    coins += 40;
    delta = 40;
    message = "Skipped intel (+40c cash reserve interest).";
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

  const cut = Math.max(150, Math.round(state.rival.netWorth * 0.12));
  const stolen = 120;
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
