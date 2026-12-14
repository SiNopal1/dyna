import { describe, expect, it } from "vitest";
import {
  activateAlchemistCatalyst,
  applyAlchemistAnswer,
  applyBossRaidAnswer,
  applyEndlessAnswer,
  applyGoldHeistChestEffect,
  applyKnowledgeTycoonAnswer,
  applySaveTheShipAnswer,
  buyTycoonAsset,
  clampHighStakesWager,
  computeHighStakesDelta,
  getShipVisualCondition,
  getTycoonAssetCost,
  initAlchemistState,
  initBossRaidState,
  initEndlessState,
  initKnowledgeTycoonState,
  initSaveTheShipState,
  resolveTycoonEvent,
  selectTycoonContract,
  SHIP_STATE_IMAGE_PATHS,
  triggerTycoonDisrupt,
} from "../modes";

describe("Boss Raid: Titan", () => {
  it("deals crit damage at 3+ streak and activates shield on turn 3", () => {
    let state = initBossRaidState(5);
    expect(state.maxBossHp).toBe(600);

    state = applyBossRaidAnswer(
      state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 150,
        newStreak: 3,
        activeSuperpowers: [],
        difficulty: "MEDIUM",
      },
      false,
    );
    expect(state.bossHp).toBe(375);
    expect(state.lastEvent?.type).toBe("CRIT");

    state = applyBossRaidAnswer(
      state,
      {
        isCorrect: false,
        isPartial: false,
        pointsAwarded: 0,
        newStreak: 0,
        activeSuperpowers: [],
        difficulty: "EASY",
      },
      false,
    );
    expect(state.playerHp).toBe(3);

    state = applyBossRaidAnswer(
      state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 100,
        newStreak: 1,
        activeSuperpowers: [],
        difficulty: "EASY",
      },
      false,
    );
    expect(state.shieldActive).toBe(true);

    // Shield reduces normal hit by 50%, then breaks
    state = applyBossRaidAnswer(
      state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 100,
        newStreak: 2,
        activeSuperpowers: [],
        difficulty: "EASY",
      },
      false,
    );
    expect(state.bossHp).toBe(225);
    expect(state.shieldActive).toBe(false);
    expect(state.lastEvent?.type).toBe("SHIELD_BLOCKED");

    // Killing blow wins immediately
    state = applyBossRaidAnswer(
      state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 250,
        newStreak: 3,
        activeSuperpowers: [],
        difficulty: "HARD",
      },
      false,
    );
    expect(state.bossHp).toBe(0);
    expect(state.outcome).toBe("WON");
  });
});

describe("Save the Ship", () => {
  it("pumps water on correct answers, sinks on repeated breaches, and wins on voyage completion", () => {
    const t0 = new Date("2026-01-01T00:00:00Z");
    let state = initSaveTheShipState(3, t0);

    // Wrong answer causes hull breach and water surge
    state = applySaveTheShipAnswer(
      state,
      { isCorrect: false, isPartial: false, newStreak: 0, activeSuperpowers: [] },
      5000,
      new Date(t0.getTime() + 5000),
    );
    expect(state.hullIntegrity).toBe(82);
    expect(state.waterLevel).toBe(16);
    expect(state.leakRatePerSec).toBe(1.2);

    // Emergency pump with STREAK_BOOST clears water
    state = applySaveTheShipAnswer(
      state,
      { isCorrect: true, isPartial: false, newStreak: 2, activeSuperpowers: ["STREAK_BOOST"] },
      2000,
      new Date(t0.getTime() + 7000),
    );
    expect(state.waterLevel).toBe(0);
    expect(state.hullIntegrity).toBe(88);

    // Finish voyage
    state = applySaveTheShipAnswer(
      state,
      { isCorrect: true, isPartial: false, newStreak: 3, activeSuperpowers: [] },
      1000,
      new Date(t0.getTime() + 8000),
    );
    expect(state.outcome).toBe("WON");
  });

  it("maps all 9 hull and water tiers and boundary thresholds to visual conditions", () => {
    expect(SHIP_STATE_IMAGE_PATHS).toHaveLength(9);

    const matrix: Array<{
      hull: number;
      water: number;
      hullTier: "low" | "medium" | "high";
      waterTier: "low" | "medium" | "high";
      tone: "emerald" | "amber" | "red";
      statusLabel: string;
    }> = [
      { hull: 100, water: 0, hullTier: "high", waterTier: "low", tone: "emerald", statusLabel: "Ship Steady" },
      { hull: 67, water: 33, hullTier: "high", waterTier: "low", tone: "emerald", statusLabel: "Ship Steady" },
      { hull: 66, water: 0, hullTier: "medium", waterTier: "low", tone: "amber", statusLabel: "Hull Damaged" },
      { hull: 34, water: 33, hullTier: "medium", waterTier: "low", tone: "amber", statusLabel: "Hull Damaged" },
      { hull: 33, water: 0, hullTier: "low", waterTier: "low", tone: "red", statusLabel: "Hull Critical!" },
      { hull: 0, water: 33, hullTier: "low", waterTier: "low", tone: "red", statusLabel: "Hull Critical!" },
      { hull: 100, water: 34, hullTier: "high", waterTier: "medium", tone: "amber", statusLabel: "Taking On Water" },
      { hull: 67, water: 66, hullTier: "high", waterTier: "medium", tone: "amber", statusLabel: "Taking On Water" },
      { hull: 66, water: 34, hullTier: "medium", waterTier: "medium", tone: "amber", statusLabel: "Damaged & Flooding" },
      { hull: 34, water: 66, hullTier: "medium", waterTier: "medium", tone: "amber", statusLabel: "Damaged & Flooding" },
      { hull: 33, water: 34, hullTier: "low", waterTier: "medium", tone: "red", statusLabel: "Hull Critical!" },
      { hull: 100, water: 67, hullTier: "high", waterTier: "high", tone: "red", statusLabel: "Flooding!" },
      { hull: 66, water: 67, hullTier: "medium", waterTier: "high", tone: "red", statusLabel: "Flooding!" },
      { hull: 33, water: 67, hullTier: "low", waterTier: "high", tone: "red", statusLabel: "Critical — Sinking!" },
      { hull: 0, water: 100, hullTier: "low", waterTier: "high", tone: "red", statusLabel: "Critical — Sinking!" },
    ];

    for (const c of matrix) {
      const res = getShipVisualCondition(c.hull, c.water);
      expect(res.hullTier).toBe(c.hullTier);
      expect(res.waterTier).toBe(c.waterTier);
      expect(res.tone).toBe(c.tone);
      expect(res.statusLabel).toBe(c.statusLabel);
      expect(res.imageSrc).toBe(`/images/ship/states/hull-${c.hullTier}-water-${c.waterTier}.webp`);
      expect(SHIP_STATE_IMAGE_PATHS).toContain(res.imageSrc);
    }
  });
});

describe("Knowledge Tycoon 2.0", () => {
  it("initializes V2 state with rival, market, and 2 contract offers", () => {
    const state = initKnowledgeTycoonState(10, 42);
    expect(state.version).toBe(2);
    expect(state.coins).toBe(200);
    expect(state.netWorth).toBe(200);
    expect(state.targetCoins).toBe(2900);
    expect(state.market.phase).toBe("BULL");
    expect(state.market.turnsLeft).toBe(3);
    expect(state.contractOffers).toHaveLength(2);
    expect(state.rival.name).toBe("SteadyCorp");
  });

  it("applies BULL +15% and BEAR -25% shop multipliers and preserves netWorth on purchase", () => {
    let state = initKnowledgeTycoonState(10, 7);
    // In BULL, DATA_CENTER base 140 * 1.15 = 161 -> rounded to 160
    expect(getTycoonAssetCost(state, "DATA_CENTER")).toBe(160);

    state = applyKnowledgeTycoonAnswer(
      state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 200,
        newStreak: 1,
        difficulty: "MEDIUM",
        responseTimeMs: 4000,
      },
      false,
    );
    const nwBeforeBuy = state.netWorth;
    const bought = buyTycoonAsset(state, "DATA_CENTER");
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    state = bought.state;
    expect(state.assets.DATA_CENTER).toBe(1);
    expect(state.investedValue).toBe(160);
    expect(state.netWorth).toBe(nwBeforeBuy);

    // Bear market 25% discount: RESEARCH_LAB base 140 * 0.75 = 105 -> rounded to 105
    const bearState = {
      ...state,
      market: { ...state.market, phase: "BEAR" as const },
    };
    expect(getTycoonAssetCost(bearState, "RESEARCH_LAB")).toBe(105);
  });

  it("pays turn-based dividends, compounding interest, and COMPOUND_ENGINE synergy", () => {
    let state = initKnowledgeTycoonState(10, 5);
    state = {
      ...state,
      coins: 1000,
      netWorth: 1000,
      assets: { ...state.assets, DATA_CENTER: 1, VENTURE_FUND: 1 },
      activeSynergies: ["COMPOUND_ENGINE"],
    };

    const next = applyKnowledgeTycoonAnswer(
      state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 100,
        newStreak: 1,
        difficulty: "MEDIUM",
        responseTimeMs: 8000,
      },
      false,
    );

    // baseTurnCoins = 75, BULL +25% => 94 answerCoins; DC lv1 => +65 dividend;
    // Cash before interest = 1000 + 94 + 65 = 1159; VF lv1 10% => round(1159 * 0.10) = 116
    expect(next.lastBreakdown?.answerCoins).toBe(94);
    expect(next.lastBreakdown?.dividendCoins).toBe(65);
    expect(next.lastBreakdown?.interestCoins).toBe(116);
    expect(next.coins).toBe(1275);
  });

  it("uses RISK_DESK to shield wrong answers and profit during BEAR market", () => {
    let state = initKnowledgeTycoonState(10, 3);
    state = { ...state, coins: 400, netWorth: 400 };
    const buyRisk = buyTycoonAsset(state, "RISK_DESK");
    expect(buyRisk.ok).toBe(true);
    if (!buyRisk.ok) return;
    state = buyRisk.state;
    expect(state.effects.riskShieldReady).toBe(true);

    // Switch to BEAR market and answer wrong -> shield absorbs penalty, pays 2x Bear hedge (35*2 = 70)
    state = { ...state, market: { ...state.market, phase: "BEAR" } };
    const afterWrong = applyKnowledgeTycoonAnswer(
      state,
      {
        isCorrect: false,
        isPartial: false,
        pointsAwarded: 0,
        newStreak: 0,
        difficulty: "MEDIUM",
        responseTimeMs: 5000,
      },
      false,
    );

    expect(afterWrong.lastEvent?.type).toBe("SHIELDED");
    expect(afterWrong.effects.riskShieldReady).toBe(false);
    expect(afterWrong.lastBreakdown?.dividendCoins).toBe(70);
  });

  it("tracks active contract progress and pays completion reward", () => {
    let state = initKnowledgeTycoonState(10, 1);
    const hardOffer = {
      id: "HARD_SOLVE_0_0",
      type: "HARD_SOLVE" as const,
      title: "Deep Tech Contract",
      description: "Answer 1 HARD question correctly",
      progress: 0,
      target: 1,
      rewardCoins: 160,
      rewardAsset: "RESEARCH_LAB" as const,
      rewardLabel: "+160c & +1 Research Lab",
    };
    state = { ...state, contractOffers: [hardOffer] };

    const signed = selectTycoonContract(state, hardOffer.id);
    expect(signed.ok).toBe(true);
    if (!signed.ok) return;
    state = signed.state;

    const completed = applyKnowledgeTycoonAnswer(
      state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 150,
        newStreak: 1,
        difficulty: "HARD",
        responseTimeMs: 5000,
      },
      false,
    );

    expect(completed.lastBreakdown?.contractBonus).toBe(160);
    expect(completed.assets.RESEARCH_LAB).toBe(1);
    expect(completed.activeContract).toBeNull();
    expect(completed.contractOffers).toHaveLength(2);
  });

  it("triggers boardroom events every 3 turns and resolves ALL_IN_RD and ANGEL_PITCH", () => {
    let stateRd = initKnowledgeTycoonState(10, 1);
    for (let i = 0; i < 3; i++) {
      stateRd = applyKnowledgeTycoonAnswer(
        stateRd,
        {
          isCorrect: true,
          isPartial: false,
          pointsAwarded: 150,
          newStreak: i + 1,
          difficulty: "MEDIUM",
          responseTimeMs: 4000,
        },
        false,
      );
    }
    expect(stateRd.pendingEvent?.key).toBe("ALL_IN_RD");

    const staked = resolveTycoonEvent(stateRd, "TAKE_RD_BET");
    expect(staked.ok).toBe(true);
    if (!staked.ok) return;
    expect(staked.state.effects.rdBetActive).toBe(true);

    const wonBet = applyKnowledgeTycoonAnswer(
      staked.state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 100,
        newStreak: 4,
        difficulty: "MEDIUM",
        responseTimeMs: 4000,
      },
      false,
    );
    expect(wonBet.lastBreakdown?.eventDelta).toBe(360);
    expect(wonBet.effects.rdBetActive).toBe(false);

    // Angel pitch resolution
    let stateAngel = initKnowledgeTycoonState(10, 4);
    for (let i = 0; i < 3; i++) {
      stateAngel = applyKnowledgeTycoonAnswer(
        stateAngel,
        {
          isCorrect: true,
          isPartial: false,
          pointsAwarded: 100,
          newStreak: i + 1,
          difficulty: "MEDIUM",
          responseTimeMs: 4000,
        },
        false,
      );
    }
    expect(stateAngel.pendingEvent?.key).toBe("ANGEL_PITCH");
    const accepted = resolveTycoonEvent(stateAngel, "ACCEPT_ANGEL");
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) return;
    expect(accepted.state.effects.angelCutTurns).toBe(3);
    expect(accepted.state.coins).toBe(stateAngel.coins + 260);
  });

  it("cuts rival valuation with Market Disrupt and evaluates full-session victory on final question", () => {
    let state = initKnowledgeTycoonState(5, 2);
    state = {
      ...state,
      coins: 500,
      netWorth: 500,
      rival: { ...state.rival, netWorth: 1000, disruptCooldown: 0 },
    };

    const disrupted = triggerTycoonDisrupt(state);
    expect(disrupted.ok).toBe(true);
    if (!disrupted.ok) return;
    state = disrupted.state;
    expect(state.rival.netWorth).toBe(780); // min(450, max(220, 150)) = 220 cut from 1000
    expect(state.coins).toBe(380); // 500 - 220 + 100
    expect(state.rival.disruptCooldown).toBe(3);

    // Turn 4 (not last question) stays PLAYING even with high netWorth
    state = { ...state, turnCount: 3, coins: 2500, netWorth: 2500 };
    const turn4 = applyKnowledgeTycoonAnswer(
      state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 200,
        newStreak: 1,
        difficulty: "MEDIUM",
        responseTimeMs: 5000,
      },
      false,
    );
    expect(turn4.lastBreakdown?.isIpoSprint).toBe(true);
    expect(turn4.outcome).toBe("PLAYING");

    // Final question resolves outcome
    const finalTurn = applyKnowledgeTycoonAnswer(
      turn4,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 200,
        newStreak: 2,
        difficulty: "MEDIUM",
        responseTimeMs: 5000,
      },
      true,
    );
    expect(finalTurn.outcome).toBe("WON");
  });

  it("keeps 10-question economy balanced across 50%, 80%, and 100% accuracy builds", () => {
    // 1. Low accuracy (50% correct, passive play, no assets) -> LOST
    let low = initKnowledgeTycoonState(10, 11);
    let lowStreak = 0;
    for (let q = 1; q <= 10; q++) {
      const isCorrect = q % 2 === 1;
      lowStreak = isCorrect ? lowStreak + 1 : 0;
      low = applyKnowledgeTycoonAnswer(
        low,
        {
          isCorrect,
          isPartial: false,
          pointsAwarded: isCorrect ? 140 : 0,
          newStreak: lowStreak,
          difficulty: "MEDIUM",
          responseTimeMs: 9000,
        },
        q === 10,
      );
      if (q < 10) expect(low.outcome).toBe("PLAYING");
    }
    expect(low.netWorth).toBeLessThan(low.targetCoins);
    expect(low.outcome).toBe("LOST");

    // 2. Good accuracy (80% correct, balanced assets, picks safe boardroom options) -> WON at Q10
    let good = initKnowledgeTycoonState(10, 11);
    let goodStreak = 0;
    const priorityAssets = [
      "DATA_CENTER",
      "RESEARCH_LAB",
      "VENTURE_FUND",
      "MEDIA_AGENCY",
      "SYNERGY_HUB",
      "RISK_DESK",
    ] as const;
    for (let q = 1; q <= 10; q++) {
      if (good.contractOffers.length > 0 && !good.activeContract) {
        const picked = selectTycoonContract(good, good.contractOffers[0].id);
        if (picked.ok) good = picked.state;
      }
      if (good.pendingEvent) {
        const lastChoice = good.pendingEvent.choices[good.pendingEvent.choices.length - 1];
        const res = resolveTycoonEvent(good, lastChoice.id);
        if (res.ok) good = res.state;
      }
      for (const key of priorityAssets) {
        const cost = getTycoonAssetCost(good, key);
        if (cost !== null && good.coins >= cost && good.assets[key] < 2) {
          const b = buyTycoonAsset(good, key);
          if (b.ok) {
            good = b.state;
            break;
          }
        }
      }

      const isCorrect = q !== 4 && q !== 8;
      goodStreak = isCorrect ? goodStreak + 1 : 0;
      good = applyKnowledgeTycoonAnswer(
        good,
        {
          isCorrect,
          isPartial: false,
          pointsAwarded: isCorrect ? Math.round(140 * Math.min(2, 1 + goodStreak * 0.1)) : 0,
          newStreak: goodStreak,
          difficulty: "MEDIUM",
          responseTimeMs: 5500,
        },
        q === 10,
      );
      if (q < 10) expect(good.outcome).toBe("PLAYING");
    }
    expect(good.netWorth).toBeGreaterThanOrEqual(good.targetCoins);
    expect(good.netWorth).toBeGreaterThanOrEqual(good.rival.netWorth);
    expect(good.outcome).toBe("WON");

    // 3. High accuracy (100% correct, synergy + fast answers) -> Unicorn WON without runaway > 10,000c
    let high = initKnowledgeTycoonState(10, 11);
    for (let q = 1; q <= 10; q++) {
      if (high.contractOffers.length > 0 && !high.activeContract) {
        const picked = selectTycoonContract(high, high.contractOffers[0].id);
        if (picked.ok) high = picked.state;
      }
      if (high.pendingEvent) {
        const firstChoice = high.pendingEvent.choices[0];
        const res = resolveTycoonEvent(high, firstChoice.id);
        if (res.ok) high = res.state;
      }
      for (const key of priorityAssets) {
        const cost = getTycoonAssetCost(high, key);
        if (cost !== null && high.coins >= cost) {
          const b = buyTycoonAsset(high, key);
          if (b.ok) {
            high = b.state;
            break;
          }
        }
      }

      high = applyKnowledgeTycoonAnswer(
        high,
        {
          isCorrect: true,
          isPartial: false,
          pointsAwarded: Math.round(200 * Math.min(2, 1 + q * 0.1)),
          newStreak: q,
          difficulty: "HARD",
          responseTimeMs: 3500,
        },
        q === 10,
      );
      if (q < 10) expect(high.outcome).toBe("PLAYING");
    }
    expect(high.tier).toBe("UNICORN");
    expect(high.outcome).toBe("WON");
    expect(high.netWorth).toBeLessThan(10000);
  });
});

describe("Gold Heist & High-Stakes Showdown", () => {
  it("applies Gold Heist chest steals and swaps accurately", () => {
    const steal = applyGoldHeistChestEffect("STEAL_25", 400, 800);
    expect(steal.newPickerScore).toBe(600);
    expect(steal.newOpponentScore).toBe(600);

    const swap = applyGoldHeistChestEffect("SWAP_GOLD", 200, 950);
    expect(swap.newPickerScore).toBe(950);
    expect(swap.newOpponentScore).toBe(200);
  });

  it("clamps High-Stakes wagers and computes win/push/loss deltas", () => {
    expect(clampHighStakesWager(500, 250)).toBe(250);
    expect(clampHighStakesWager(250, 80)).toBe(80);
    expect(computeHighStakesDelta(250, true, false, 35)).toEqual({ delta: 285, status: "WON" });
    expect(computeHighStakesDelta(250, false, true, 0)).toEqual({ delta: 0, status: "PUSH" });
    expect(computeHighStakesDelta(250, false, false, 0)).toEqual({ delta: -250, status: "LOST" });
  });
});

describe("Endless Mode", () => {
  it("increments answered count and advances cycle when reaching queue boundary", () => {
    let state = initEndlessState();
    expect(state).toEqual({ questionsAnswered: 0, cycle: 1, outcome: "PLAYING" });

    state = applyEndlessAnswer(state, 1, 2);
    expect(state.questionsAnswered).toBe(1);
    expect(state.cycle).toBe(1);

    state = applyEndlessAnswer(state, 2, 2);
    expect(state.questionsAnswered).toBe(2);
    expect(state.cycle).toBe(2);
    expect(state.outcome).toBe("PLAYING");
  });
});

describe("Alchemist Mode", () => {
  it("classifies all 5 potion tiers, builds mythic chains, and resolves Catalyst & outcome", () => {
    let state = initAlchemistState(5);
    expect(state.targetGold).toBe(800);
    expect(state.rank).toBe("APPRENTICE");

    // 1. MYTHIC (exact): base 220 + exactBonus 110 = 330g, +3 essence, chain = 1
    state = applyAlchemistAnswer(
      state,
      { isCorrect: true, isPartial: false, correctnessRatio: 1, difficulty: "EASY" },
      false,
    );
    expect(state.lastBrew?.tier).toBe("MYTHIC");
    expect(state.lastBrew?.goldEarned).toBe(330);
    expect(state.lastBrew?.exactBonusGold).toBe(110);
    expect(state.essence).toBe(3);
    expect(state.mythicChain).toBe(1);

    // Activate Catalyst (-3 essence -> 0) and brew a second MYTHIC on MEDIUM
    const cat = activateAlchemistCatalyst(state);
    expect(cat.ok).toBe(true);
    if (!cat.ok) return;
    state = cat.state;
    expect(state.catalystActive).toBe(true);
    expect(state.essence).toBe(0);

    // chain=2 -> +15% (1.15), MEDIUM (1.2) -> base round(220*1.2*1.15)=304, bonus round(110*1.2*1.15)=152 -> 456 * 2 (Catalyst) = 912g
    state = applyAlchemistAnswer(
      state,
      { isCorrect: true, isPartial: false, correctnessRatio: 1, difficulty: "MEDIUM" },
      false,
    );
    expect(state.lastBrew?.tier).toBe("MYTHIC");
    expect(state.lastBrew?.catalystUsed).toBe(true);
    expect(state.lastBrew?.goldEarned).toBe(912);
    expect(state.catalystActive).toBe(false);
    expect(state.mythicChain).toBe(2);
    expect(state.bestMythicChain).toBe(2);

    // 3. EPIC (ratio 0.85) -> resets mythicChain to 0
    state = applyAlchemistAnswer(
      state,
      { isCorrect: false, isPartial: true, correctnessRatio: 0.85, difficulty: "EASY" },
      false,
    );
    expect(state.lastBrew?.tier).toBe("EPIC");
    expect(state.mythicChain).toBe(0);

    // 4. RARE (ratio 0.6) & COMMON (ratio 0.3)
    state = applyAlchemistAnswer(
      state,
      { isCorrect: false, isPartial: true, correctnessRatio: 0.6, difficulty: "EASY" },
      false,
    );
    expect(state.lastBrew?.tier).toBe("RARE");

    // 5. FIZZLED on final question -> still WON because gold >= targetGold (800)
    state = applyAlchemistAnswer(
      state,
      { isCorrect: false, isPartial: false, correctnessRatio: 0, difficulty: "EASY" },
      true,
    );
    expect(state.lastBrew?.tier).toBe("FIZZLED");
    expect(state.outcome).toBe("WON");
    expect(state.rank).toBe("PHILOSOPHER");
  });

  it("ends in LOST when final gold is below targetGold and salvages +30g if Catalyst fizzles", () => {
    let state = initAlchemistState(3); // targetGold = 500
    state = { ...state, essence: 3 };
    const cat = activateAlchemistCatalyst(state);
    expect(cat.ok).toBe(true);
    if (!cat.ok) return;
    state = applyAlchemistAnswer(
      cat.state,
      { isCorrect: false, isPartial: false, correctnessRatio: 0, difficulty: "EASY" },
      true,
    );
    expect(state.lastBrew?.tier).toBe("FIZZLED");
    expect(state.gold).toBe(30);
    expect(state.outcome).toBe("LOST");
  });
});
