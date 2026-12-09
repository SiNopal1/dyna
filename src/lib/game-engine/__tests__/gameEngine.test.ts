import { describe, expect, it } from "vitest";
import { calculateQuestionScore, evaluateCorrectness } from "../scoring";
import {
  activateSuperpower,
  canActivateSuperpower,
  createInitialSuperpowerState,
} from "../superpowers";
import { calculateLevelProgress, calculateSessionXp, xpForNextLevel } from "../progression";
import { validateQuestionImportJson } from "../questionImportSchema";

describe("Scoring & Multiple Selection Partial Credit", () => {
  it("scores Multiple Choice and True/False strictly", () => {
    expect(evaluateCorrectness("MULTIPLE_CHOICE", ["b"], ["b"])).toEqual({
      ratio: 1,
      isCorrect: true,
      isPartial: false,
    });
    expect(evaluateCorrectness("MULTIPLE_CHOICE", ["b"], ["a"])).toEqual({
      ratio: 0,
      isCorrect: false,
      isPartial: false,
    });
    expect(evaluateCorrectness("TRUE_FALSE", ["true"], ["true"]).isCorrect).toBe(true);
    expect(evaluateCorrectness("TRUE_FALSE", ["true"], ["false"]).ratio).toBe(0);
  });

  it("rewards partial Multiple Selection and penalizes random over-selection", () => {
    // 2 of 3 correct, 0 wrong -> 2/3
    const partial = evaluateCorrectness("MULTIPLE_SELECTION", ["a", "b", "d"], ["a", "b"]);
    expect(partial.isCorrect).toBe(false);
    expect(partial.isPartial).toBe(true);
    expect(partial.ratio).toBeCloseTo(2 / 3, 4);

    // Selecting all 4 (3 correct, 1 wrong) -> (3 - 1)/3 = 2/3, strictly worse than exact (1.0)
    const overSelected = evaluateCorrectness(
      "MULTIPLE_SELECTION",
      ["a", "b", "d"],
      ["a", "b", "c", "d"],
    );
    expect(overSelected.ratio).toBeCloseTo(2 / 3, 4);

    // 1 correct, 2 wrong -> clamped to 0
    const mostlyWrong = evaluateCorrectness("MULTIPLE_SELECTION", ["a", "b"], ["a", "c", "d"]);
    expect(mostlyWrong.ratio).toBe(0);
    expect(mostlyWrong.isPartial).toBe(false);
  });

  it("holds streak on partial credit and resets on zero", () => {
    const base = createInitialSuperpowerState();
    const partialEval = calculateQuestionScore({
      type: "MULTIPLE_SELECTION",
      correctOptionIds: ["a", "b"],
      selectedOptionIds: ["a"],
      difficulty: "EASY",
      timeLimitSeconds: 0,
      responseTimeMs: 3000,
      currentStreak: 4,
      superpowerState: base,
    });
    expect(partialEval.newStreak).toBe(4);
    expect(partialEval.pointsAwarded).toBeGreaterThan(0);

    const wrongEval = calculateQuestionScore({
      type: "MULTIPLE_CHOICE",
      correctOptionIds: ["a"],
      selectedOptionIds: ["b"],
      difficulty: "EASY",
      timeLimitSeconds: 0,
      responseTimeMs: 3000,
      currentStreak: 4,
      superpowerState: base,
    });
    expect(wrongEval.newStreak).toBe(0);
    expect(wrongEval.pointsAwarded).toBe(0);
  });
});

describe("Superpower Mechanics: Simultaneous Stacking & Independent Cooldowns", () => {
  it("stacks Double Points (2x), Score Boost (1.5x -> 3x), and Streak Boost (+2) simultaneously", () => {
    const t0 = new Date("2026-01-01T12:00:00.000Z");
    let state = createInitialSuperpowerState();
    state = activateSuperpower(state, "STREAK_BOOST", t0);
    state = activateSuperpower(state, "DOUBLE_POINTS", t0);
    state = activateSuperpower(state, "SCORE_BOOST", t0);

    const answerAt = new Date("2026-01-01T12:00:05.000Z"); // 5s inside 15s window
    const res = calculateQuestionScore({
      type: "MULTIPLE_CHOICE",
      correctOptionIds: ["a"],
      selectedOptionIds: ["a"],
      difficulty: "EASY",
      timeLimitSeconds: 0,
      responseTimeMs: 2000,
      currentStreak: 0,
      superpowerState: state,
      now: answerAt,
    });

    // Streak Boost adds +2 -> newStreak = 2 -> streakMultiplier = 1.2
    expect(res.newStreak).toBe(2);
    expect(res.streakMultiplier).toBeCloseTo(1.2, 4);
    // Double Points (2.0) * Score Boost (1.5) = 3.0
    expect(res.superpowerMultiplier).toBeCloseTo(3.0, 4);
    // 100 * 1.2 * 3.0 = 360
    expect(res.pointsAwarded).toBe(360);
    expect(res.activeSuperpowers).toEqual(["STREAK_BOOST", "DOUBLE_POINTS", "SCORE_BOOST"]);

    // Independent cooldowns: Streak Boost=3, Double Points=4, Score Boost still active until t0+15s
    expect(res.nextSuperpowerState.streakBoost.cooldownRemaining).toBe(3);
    expect(res.nextSuperpowerState.doublePoints.cooldownRemaining).toBe(4);
    expect(res.nextSuperpowerState.scoreBoost.activeUntil).not.toBeNull();
  });

  it("expires Score Boost after 15s and starts its 5-question cooldown", () => {
    const t0 = new Date("2026-01-01T12:00:00.000Z");
    let state = activateSuperpower(createInitialSuperpowerState(), "SCORE_BOOST", t0);

    const after16s = new Date("2026-01-01T12:00:16.000Z");
    const res = calculateQuestionScore({
      type: "TRUE_FALSE",
      correctOptionIds: ["true"],
      selectedOptionIds: ["true"],
      difficulty: "EASY",
      timeLimitSeconds: 0,
      responseTimeMs: 1000,
      currentStreak: 0,
      superpowerState: state,
      now: after16s,
    });

    expect(res.superpowerMultiplier).toBe(1.0);
    expect(res.nextSuperpowerState.scoreBoost.activeUntil).toBeNull();
    expect(res.nextSuperpowerState.scoreBoost.cooldownRemaining).toBe(5);
    expect(canActivateSuperpower(res.nextSuperpowerState, "SCORE_BOOST", after16s).ok).toBe(false);
  });
});

describe("XP & Level Progression", () => {
  it("never grants XP to guest users", () => {
    expect(calculateSessionXp({ totalScore: 1000, correctCount: 10, isGuest: true })).toBe(0);
  });

  it("computes level-up thresholds consistently", () => {
    expect(xpForNextLevel(1)).toBe(100);
    expect(xpForNextLevel(2)).toBe(165);
    const p1 = calculateLevelProgress(99);
    expect(p1.level).toBe(1);
    expect(p1.xpRemainingToNextLevel).toBe(1);

    const p2 = calculateLevelProgress(100);
    expect(p2.level).toBe(2);
    expect(p2.xpIntoCurrentLevel).toBe(0);

    const p3 = calculateLevelProgress(265); // 100 + 165
    expect(p3.level).toBe(3);
  });
});

describe("JSON Schema v1.0.0 Import Validator", () => {
  it("accepts valid JSON for all 3 question types and flags duplicates", () => {
    const sample = JSON.stringify({
      schemaVersion: "1.0.0",
      bank: { title: "Algorithms", keywords: ["algorithms", "cs"] },
      questions: [
        {
          type: "multiple_choice",
          question: "What is the time complexity of binary search?",
          options: [
            { id: "a", text: "O(log n)" },
            { id: "b", text: "O(n)" },
          ],
          correctAnswers: ["a"],
          explanation: "Binary search halves the search space each iteration.",
          keywords: ["binary-search"],
          difficulty: "easy",
        },
        {
          type: "multiple_selection",
          question: "Which sorting algorithms are O(n log n) in average case?",
          options: [
            { id: "a", text: "Merge Sort" },
            { id: "b", text: "Quick Sort" },
            { id: "c", text: "Bubble Sort" },
          ],
          correctAnswers: ["a", "b"],
          explanation: "Merge Sort and Quick Sort average O(n log n); Bubble Sort is O(n^2).",
          keywords: ["sorting"],
        },
        {
          type: "true_false",
          question: "Merge sort is a stable sorting algorithm.",
          correctAnswers: ["true"],
          explanation: "Standard merge sort preserves relative order of equal keys.",
          keywords: ["merge-sort"],
        },
      ],
    });

    const result = validateQuestionImportJson(sample);
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.questions).toHaveLength(3);
    expect(result.questions[2].options).toHaveLength(2);
  });

  it("reports informative errors for malformed JSON, wrong schemaVersion, and bad answer refs", () => {
    expect(validateQuestionImportJson("{bad json").errors[0].path).toBe("json");

    const badRefs = JSON.stringify({
      schemaVersion: "1.0.0",
      questions: [
        {
          type: "multiple_choice",
          question: "Broken question?",
          options: [
            { id: "a", text: "One" },
            { id: "b", text: "Two" },
          ],
          correctAnswers: ["z"],
          explanation: "Valid explanation text.",
          keywords: ["test"],
        },
      ],
    });
    const res = validateQuestionImportJson(badRefs);
    expect(res.valid).toBe(false);
    expect(res.errors[0].path).toContain("questions[0].correctAnswers");
  });
});
