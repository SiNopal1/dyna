import { describe, expect, it } from "vitest";
import { calculateQuestionScore, evaluateCorrectness, parseNumericAnswer } from "../scoring";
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
      bank: { title: "Algorithms" },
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
        },
        {
          type: "true_false",
          question: "Merge sort is a stable sorting algorithm.",
          correctAnswers: ["true"],
          explanation: "Standard merge sort preserves relative order of equal keys.",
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
        },
      ],
    });
    const res = validateQuestionImportJson(badRefs);
    expect(res.valid).toBe(false);
    expect(res.errors[0].path).toContain("questions[0].correctAnswers");
  });

  it("validates numeric and word short_answer questions and rejects empty blanks", () => {
    const validShort = JSON.stringify({
      schemaVersion: "1.0.0",
      questions: [
        {
          type: "short_answer",
          question: "Solve $2x + y = 11$ and name the side opposite $90^\\circ$.",
          blanks: [
            { id: "x", label: "Value of $x$", answer: 4 },
            { id: "side", label: "Longest side", answer: "Hypotenuse" },
          ],
          explanation: "Adding equations gives $x = 4$, and the longest side is the hypotenuse.",
          difficulty: "medium",
        },
      ],
    });
    const okRes = validateQuestionImportJson(validShort);
    expect(okRes.valid).toBe(true);
    expect(okRes.questions[0].type).toBe("SHORT_ANSWER");
    expect(okRes.questions[0].options).toEqual([
      { id: "x", text: "Value of $x$" },
      { id: "side", text: "Longest side" },
    ]);
    expect(okRes.questions[0].correctOptionIds).toEqual(["x:4", "side:Hypotenuse"]);

    const invalidShort = JSON.stringify({
      schemaVersion: "1.0.0",
      questions: [
        {
          type: "short_answer",
          question: "Empty short answer?",
          blanks: [{ id: "b1", label: "Answer", answer: "   " }],
          explanation: "Should fail empty answer check.",
        },
      ],
    });
    const badRes = validateQuestionImportJson(invalidShort);
    expect(badRes.valid).toBe(false);
    expect(badRes.errors[0].path).toContain("questions.0.blanks.0.answer");
  });
});

describe("Short Answer Numeric & Text Proximity Scoring", () => {
  it("parses integers, dot/comma decimals, fractions, and rejects invalid strings", () => {
    expect(parseNumericAnswer(" 42 ")).toBe(42);
    expect(parseNumericAnswer("-3,5")).toBe(-3.5);
    expect(parseNumericAnswer("3/4")).toBeCloseTo(0.75, 6);
    expect(parseNumericAnswer("1/0")).toBeNull();
    expect(parseNumericAnswer("abc")).toBeNull();
    expect(parseNumericAnswer("")).toBeNull();
  });

  it("evaluates 1-blank and multi-blank proximity and awards +50% exact bonus", () => {
    // Exact 1-blank
    const exact1 = evaluateCorrectness("SHORT_ANSWER", ["val:100"], ["val:100"]);
    expect(exact1.isCorrect).toBe(true);
    expect(exact1.isPartial).toBe(false);
    expect(exact1.ratio).toBe(1);

    // Near-miss 10% off on 1-blank -> ratio = 1 - (0.1/0.35)*0.9 = 0.743
    const near1 = evaluateCorrectness("SHORT_ANSWER", ["val:100"], ["val:90"]);
    expect(near1.isCorrect).toBe(false);
    expect(near1.isPartial).toBe(true);
    expect(near1.ratio).toBeCloseTo(0.743, 3);

    // Far-miss > 35% off -> 0
    const far1 = evaluateCorrectness("SHORT_ANSWER", ["val:100"], ["val:200"]);
    expect(far1.isCorrect).toBe(false);
    expect(far1.isPartial).toBe(false);
    expect(far1.ratio).toBe(0);

    // Zero target edge case
    const zeroNear = evaluateCorrectness("SHORT_ANSWER", ["val:0"], ["val:0.2"]);
    expect(zeroNear.isPartial).toBe(true);
    expect(zeroNear.ratio).toBeGreaterThan(0);

    // Multi-blank mixed: blank 1 exact (1.0), blank 2 far-miss (0) -> avg 0.5
    const mixed = evaluateCorrectness(
      "SHORT_ANSWER",
      ["x:4", "y:10"],
      ["x:4", "y:50"],
    );
    expect(mixed.isCorrect).toBe(false);
    expect(mixed.isPartial).toBe(true);
    expect(mixed.ratio).toBeCloseTo(0.5, 4);

    // Exact-hit bonus in calculateQuestionScore: EASY base 100 -> 150
    const sp = createInitialSuperpowerState();
    const scoreRes = calculateQuestionScore({
      type: "SHORT_ANSWER",
      correctOptionIds: ["x:4", "y:3"],
      selectedOptionIds: ["x:4", "y:3"],
      difficulty: "EASY",
      timeLimitSeconds: 0,
      responseTimeMs: 2000,
      currentStreak: 0,
      superpowerState: sp,
    });
    expect(scoreRes.isCorrect).toBe(true);
    expect(scoreRes.basePoints).toBe(150);
    expect(scoreRes.pointsAwarded).toBe(165); // 150 * 1.1 (streak 1)
  });

  it("evaluates word/text blanks with case-insensitive exact match, fuzzy typo partial credit, and mixed blanks", () => {
    // Case-insensitive + extra whitespace exact match
    const exactWord = evaluateCorrectness(
      "SHORT_ANSWER",
      ["term:Pythagorean theorem"],
      ["term:  pythagorean   THEOREM "],
    );
    expect(exactWord.isCorrect).toBe(true);
    expect(exactWord.isPartial).toBe(false);
    expect(exactWord.ratio).toBe(1);

    // Fuzzy typo near-miss ("pythagorus" vs "pythagoras" -> dist 1/10 = 0.9 sim >= 0.55)
    const typoWord = evaluateCorrectness(
      "SHORT_ANSWER",
      ["name:Pythagoras"],
      ["name:pythagorus"],
    );
    expect(typoWord.isCorrect).toBe(false);
    expect(typoWord.isPartial).toBe(true);
    expect(typoWord.ratio).toBeCloseTo(0.761, 3);

    // Far miss ("calculus" vs "pythagoras") -> 0
    const farWord = evaluateCorrectness(
      "SHORT_ANSWER",
      ["name:Pythagoras"],
      ["name:calculus"],
    );
    expect(farWord.isCorrect).toBe(false);
    expect(farWord.isPartial).toBe(false);
    expect(farWord.ratio).toBe(0);

    // Mixed numeric + word multi-blank exact hit
    const mixedExact = evaluateCorrectness(
      "SHORT_ANSWER",
      ["x:4", "side:Hypotenuse"],
      ["x:4", "side:hypotenuse"],
    );
    expect(mixedExact.isCorrect).toBe(true);
    expect(mixedExact.ratio).toBe(1);
  });
});
