import { describe, expect, it } from "vitest";
import {
  applyBossRaidAnswer,
  applyEndlessAnswer,
  applyGoldHeistChestEffect,
  applyKnowledgeTycoonAnswer,
  applySaveTheShipAnswer,
  buyTycoonUpgrade,
  clampHighStakesWager,
  computeHighStakesDelta,
  initBossRaidState,
  initEndlessState,
  initKnowledgeTycoonState,
  initSaveTheShipState,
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

describe("Knowledge Tycoon", () => {
  it("compounds coins via upgrades, passive income, and shields", () => {
    const t0 = new Date("2026-01-01T00:00:00Z");
    let state = initKnowledgeTycoonState(5, t0); // target 1500, coins 100

    state = applyKnowledgeTycoonAnswer(
      state,
      { isCorrect: true, isPartial: false, pointsAwarded: 200 },
      0,
      false,
      t0,
    );
    expect(state.coins).toBe(300);

    const buyMult = buyTycoonUpgrade(state, "COIN_MULTIPLIER");
    expect(buyMult.ok).toBe(true);
    if (!buyMult.ok) return;
    state = buyMult.state;
    expect(state.coins).toBe(150);
    expect(state.upgrades.coinMultiplierLevel).toBe(1);

    // Next answer uses 1.5x multiplier (100 * 1.5 = 150)
    state = applyKnowledgeTycoonAnswer(
      state,
      { isCorrect: true, isPartial: false, pointsAwarded: 100 },
      5000,
      false,
      t0,
    );
    expect(state.coins).toBe(300);

    // Buy Auto-Miner (200)
    const buyMiner = buyTycoonUpgrade(state, "AUTO_MINER");
    expect(buyMiner.ok).toBe(true);
    if (!buyMiner.ok) return;
    state = buyMiner.state;
    expect(state.coins).toBe(100);

    // 10s elapsed -> 2 ticks * 25 = 50 passive + 1500 earned -> WON
    state = applyKnowledgeTycoonAnswer(
      state,
      { isCorrect: true, isPartial: false, pointsAwarded: 1000 },
      10_000,
      false,
      t0,
    );
    expect(state.lastEvent?.passiveEarned).toBe(50);
    expect(state.outcome).toBe("WON");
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
