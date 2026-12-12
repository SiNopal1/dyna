import { describe, expect, it } from "vitest";
import {
  applyBossRaidAnswer,
  applyEndlessAnswer,
  applyGoldHeistChestEffect,
  applyKnowledgeTycoonAnswer,
  applySaveTheShipAnswer,
  buyTycoonAsset,
  clampHighStakesWager,
  computeHighStakesDelta,
  getTycoonAssetCost,
  initBossRaidState,
  initEndlessState,
  initKnowledgeTycoonState,
  initSaveTheShipState,
  resolveTycoonEvent,
  selectTycoonContract,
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
});

describe("Knowledge Tycoon 2.0", () => {
  it("initializes V2 state with rival, market, and 2 contract offers", () => {
    const state = initKnowledgeTycoonState(10, 42);
    expect(state.version).toBe(2);
    expect(state.coins).toBe(150);
    expect(state.netWorth).toBe(150);
    expect(state.targetCoins).toBe(3600);
    expect(state.market.phase).toBe("BULL");
    expect(state.market.turnsLeft).toBe(3);
    expect(state.contractOffers).toHaveLength(2);
    expect(state.rival.name).toBe("SteadyCorp");
  });

  it("applies BULL +25% and BEAR -35% shop multipliers and preserves netWorth on purchase", () => {
    let state = initKnowledgeTycoonState(10, 7);
    // In BULL, DATA_CENTER base 160 * 1.25 = 200
    expect(getTycoonAssetCost(state, "DATA_CENTER")).toBe(200);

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
    expect(state.investedValue).toBe(200);
    expect(state.netWorth).toBe(nwBeforeBuy);

    // Bear market 35% discount: RESEARCH_LAB base 140 * 0.65 = 91 -> rounded to 90
    const bearState = {
      ...state,
      market: { ...state.market, phase: "BEAR" as const },
    };
    expect(getTycoonAssetCost(bearState, "RESEARCH_LAB")).toBe(90);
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

    // BULL income 1.4x => 140 answerCoins; DC lv1 => +70 dividend;
    // Cash before interest = 1000 + 140 + 70 = 1210; VF lv1 12% => round(1210 * 0.12) = 145
    expect(next.lastBreakdown?.answerCoins).toBe(140);
    expect(next.lastBreakdown?.dividendCoins).toBe(70);
    expect(next.lastBreakdown?.interestCoins).toBe(145);
    expect(next.coins).toBe(1355);
  });

  it("uses RISK_DESK to shield wrong answers and profit during BEAR market", () => {
    let state = initKnowledgeTycoonState(10, 3);
    state = { ...state, coins: 400, netWorth: 400 };
    const buyRisk = buyTycoonAsset(state, "RISK_DESK");
    expect(buyRisk.ok).toBe(true);
    if (!buyRisk.ok) return;
    state = buyRisk.state;
    expect(state.effects.riskShieldReady).toBe(true);

    // Switch to BEAR market and answer wrong -> shield absorbs penalty, still pays +150c Bear hedge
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
    expect(afterWrong.lastBreakdown?.dividendCoins).toBe(150);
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
      rewardCoins: 250,
      rewardAsset: "RESEARCH_LAB" as const,
      rewardLabel: "+250c & +1 Research Lab",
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

    expect(completed.lastBreakdown?.contractBonus).toBe(250);
    expect(completed.assets.RESEARCH_LAB).toBe(1);
    expect(completed.activeContract).toBeNull();
    expect(completed.contractOffers).toHaveLength(2);
  });

  it("triggers boardroom events every 3 turns and resolves ALL_IN_RD and ANGEL_PITCH", () => {
    // Seed 2 => quarter 1 => (1 - 1 + 2) % 4 = 2 => HOSTILE_MERGER fallback to MARKET_INSIDER if no assets;
    // Seed 1 => quarter 1 => (1 - 1 + 1) % 4 = 1 => ALL_IN_RD; Seed 4 => ANGEL_PITCH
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
    expect(wonBet.lastBreakdown?.eventDelta).toBe(700);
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
    expect(accepted.state.coins).toBe(stateAngel.coins + 450);
  });

  it("cuts rival valuation with Market Disrupt and evaluates IPO Sprint win/loss", () => {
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
    expect(state.rival.netWorth).toBe(850); // max(150, 120) -> 150 cut from 1000
    expect(state.coins).toBe(320); // 500 - 300 + 120
    expect(state.rival.disruptCooldown).toBe(4);

    // Advance to last 3 turns (turnCount = 2 -> nextTurnCount = 3, 5 - 3 = 2 < 3 => IPO Sprint!)
    state = { ...state, turnCount: 2, coins: 2500, netWorth: 2500 };
    const sprintTurn = applyKnowledgeTycoonAnswer(
      state,
      {
        isCorrect: true,
        isPartial: false,
        pointsAwarded: 200,
        newStreak: 1,
        difficulty: "MEDIUM",
        responseTimeMs: 5000,
      },
      true,
    );
    expect(sprintTurn.lastBreakdown?.isIpoSprint).toBe(true);
    expect(sprintTurn.outcome).toBe("WON");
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
