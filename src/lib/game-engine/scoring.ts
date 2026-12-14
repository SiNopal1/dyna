import { GAME_CONFIG, type Difficulty, type QuestionType, type SuperpowerKey, type SuperpowerState } from "./gameConfig";
import { getActivePointMultiplier, getActiveSuperpowerKeys, tickSuperpowersAfterAnswer } from "./superpowers";

export interface CorrectnessResult {
  ratio: number; // [0, 1]
  isCorrect: boolean; // fully correct
  isPartial: boolean; // partially correct (Multiple Selection or Short Answer near-miss)
}

export interface ShortAnswerBlankEvaluation {
  id: string;
  mode: "numeric" | "text";
  target: string;
  submitted: string | null;
  relativeError: number | null;
  ratio: number;
  isExact: boolean;
}

export interface ShortAnswerEvaluationResult extends CorrectnessResult {
  blanks: ShortAnswerBlankEvaluation[];
}

/**
 * Normalizes short text answers (trimmed, lowercased, collapsed whitespace).
 */
export function normalizeShortText(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Computes iterative 2-row Levenshtein edit distance (capped at 200 chars for safety).
 */
export function levenshteinDistance(a: string, b: string): number {
  const s1 = a.slice(0, 200);
  const s2 = b.slice(0, 200);
  const m = s1.length;
  const n = s2.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j += 1) prev[j] = j;

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    const c1 = s1.charCodeAt(i - 1);
    for (let j = 1; j <= n; j += 1) {
      const cost = c1 === s2.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[n];
}

/**
 * Parses numeric short answers, supporting integers, decimals (dot or comma), and simple fractions `a/b`.
 */
export function parseNumericAnswer(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, ".");
  if (!trimmed) return null;

  const fractionMatch = /^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/.exec(trimmed);
  if (fractionMatch) {
    const numerator = Number(fractionMatch[1]);
    const denominator = Number(fractionMatch[2]);
    if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || Math.abs(denominator) <= 1e-12) {
      return null;
    }
    const result = numerator / denominator;
    return Number.isFinite(result) ? result : null;
  }

  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Splits an encoded blank entry `<id>:<value>` on the first colon.
 */
export function parseBlankKeyValue(entry: string): { id: string; rawValue: string } | null {
  const idx = entry.indexOf(":");
  if (idx <= 0) return null;
  const id = entry.slice(0, idx).trim();
  const rawValue = entry.slice(idx + 1).trim();
  if (!id) return null;
  return { id, rawValue };
}

/**
 * Evaluates multi-blank SHORT_ANSWER entries (both numeric relative proximity and fuzzy text similarity).
 */
export function evaluateShortAnswerBlanks(
  correctOptionIds: string[],
  selectedOptionIds: string[],
): ShortAnswerEvaluationResult {
  const submittedMap = new Map<string, string>();
  for (const entry of selectedOptionIds) {
    const parsed = parseBlankKeyValue(entry);
    if (parsed && !submittedMap.has(parsed.id)) {
      submittedMap.set(parsed.id, parsed.rawValue);
    }
  }

  const blanks: ShortAnswerBlankEvaluation[] = [];
  let sumRatio = 0;
  let exactCount = 0;

  for (const entry of correctOptionIds) {
    const parsedTarget = parseBlankKeyValue(entry);
    if (!parsedTarget || !parsedTarget.rawValue) continue;

    const rawSubmitted = submittedMap.get(parsedTarget.id) ?? "";
    const trimmedSubmitted = rawSubmitted.trim();
    const numericTarget = parseNumericAnswer(parsedTarget.rawValue);

    if (numericTarget !== null) {
      const submittedNum = parseNumericAnswer(rawSubmitted);
      if (submittedNum === null) {
        blanks.push({
          id: parsedTarget.id,
          mode: "numeric",
          target: parsedTarget.rawValue,
          submitted: trimmedSubmitted || null,
          relativeError: null,
          ratio: 0,
          isExact: false,
        });
        continue;
      }

      const absDiff = Math.abs(submittedNum - numericTarget);
      const err =
        Math.abs(numericTarget) <= 1e-9
          ? Math.abs(submittedNum)
          : absDiff / Math.abs(numericTarget);

      if (absDiff <= 1e-6 || err <= 1e-6) {
        exactCount += 1;
        sumRatio += 1.0;
        blanks.push({
          id: parsedTarget.id,
          mode: "numeric",
          target: parsedTarget.rawValue,
          submitted: trimmedSubmitted || null,
          relativeError: 0,
          ratio: 1.0,
          isExact: true,
        });
      } else if (err <= 0.35) {
        const blankRatio = Math.round(Math.max(0.1, 1.0 - (err / 0.35) * 0.9) * 1000) / 1000;
        sumRatio += blankRatio;
        blanks.push({
          id: parsedTarget.id,
          mode: "numeric",
          target: parsedTarget.rawValue,
          submitted: trimmedSubmitted || null,
          relativeError: err,
          ratio: blankRatio,
          isExact: false,
        });
      } else {
        blanks.push({
          id: parsedTarget.id,
          mode: "numeric",
          target: parsedTarget.rawValue,
          submitted: trimmedSubmitted || null,
          relativeError: err,
          ratio: 0,
          isExact: false,
        });
      }
    } else {
      const normTarget = normalizeShortText(parsedTarget.rawValue);
      const normSub = normalizeShortText(rawSubmitted);

      if (!normSub) {
        blanks.push({
          id: parsedTarget.id,
          mode: "text",
          target: parsedTarget.rawValue,
          submitted: null,
          relativeError: null,
          ratio: 0,
          isExact: false,
        });
        continue;
      }

      if (normSub === normTarget) {
        exactCount += 1;
        sumRatio += 1.0;
        blanks.push({
          id: parsedTarget.id,
          mode: "text",
          target: parsedTarget.rawValue,
          submitted: trimmedSubmitted,
          relativeError: 0,
          ratio: 1.0,
          isExact: true,
        });
      } else {
        const dist = levenshteinDistance(normSub, normTarget);
        const maxLen = Math.max(normSub.length, normTarget.length);
        const sim = maxLen > 0 ? 1 - dist / maxLen : 0;
        const relErr = Math.max(0, 1 - sim);

        if (sim >= 0.55) {
          const blankRatio =
            Math.round(Math.max(0.1, ((sim - 0.55) / 0.45) * 0.85 + 0.1) * 1000) / 1000;
          sumRatio += blankRatio;
          blanks.push({
            id: parsedTarget.id,
            mode: "text",
            target: parsedTarget.rawValue,
            submitted: trimmedSubmitted,
            relativeError: relErr,
            ratio: blankRatio,
            isExact: false,
          });
        } else {
          blanks.push({
            id: parsedTarget.id,
            mode: "text",
            target: parsedTarget.rawValue,
            submitted: trimmedSubmitted,
            relativeError: relErr,
            ratio: 0,
            isExact: false,
          });
        }
      }
    }
  }

  const totalBlanks = blanks.length;
  if (totalBlanks === 0) {
    return { ratio: 0, isCorrect: false, isPartial: false, blanks: [] };
  }

  const ratio = Math.round((sumRatio / totalBlanks) * 10000) / 10000;
  const isCorrect = exactCount === totalBlanks;
  const isPartial = !isCorrect && ratio > 0;

  return { ratio, isCorrect, isPartial, blanks };
}

export interface ScoreEvaluationInput {
  type: QuestionType;
  correctOptionIds: string[];
  selectedOptionIds: string[];
  difficulty: Difficulty | null;
  timeLimitSeconds: number; // 0 = untimed
  responseTimeMs: number;
  currentStreak: number;
  superpowerState: SuperpowerState;
  now?: Date;
}

export interface ScoreEvaluationResult extends CorrectnessResult {
  basePoints: number;
  speedBonus: number;
  streakMultiplier: number;
  superpowerMultiplier: number;
  pointsAwarded: number;
  newStreak: number;
  activeSuperpowers: SuperpowerKey[];
  nextSuperpowerState: SuperpowerState;
}

/**
 * Evaluates answer correctness.
 * For Multiple Selection, uses precision-penalized partial credit:
 *   ratio = max(0, (correctSelected - wrongSelected) / totalCorrect)
 * This rewards partial knowledge while ensuring selecting extra/all options never pays off.
 */
export function evaluateCorrectness(
  type: QuestionType,
  correctOptionIds: string[],
  selectedOptionIds: string[],
): CorrectnessResult {
  if (type === "SHORT_ANSWER") {
    const { ratio, isCorrect, isPartial } = evaluateShortAnswerBlanks(
      correctOptionIds,
      selectedOptionIds,
    );
    return { ratio, isCorrect, isPartial };
  }

  const correctSet = new Set(correctOptionIds);
  const selectedSet = new Set(selectedOptionIds);

  if (type === "MULTIPLE_CHOICE" || type === "TRUE_FALSE") {
    const isExact =
      selectedSet.size === 1 &&
      correctSet.size === 1 &&
      [...selectedSet][0] === [...correctSet][0];
    return {
      ratio: isExact ? 1 : 0,
      isCorrect: isExact,
      isPartial: false,
    };
  }

  if (correctSet.size === 0) {
    return { ratio: 0, isCorrect: false, isPartial: false };
  }

  let correctSelected = 0;
  let wrongSelected = 0;
  for (const id of selectedSet) {
    if (correctSet.has(id)) {
      correctSelected += 1;
    } else {
      wrongSelected += 1;
    }
  }

  const isExact = wrongSelected === 0 && correctSelected === correctSet.size;
  if (isExact) {
    return { ratio: 1, isCorrect: true, isPartial: false };
  }

  const ratio = Math.max(0, (correctSelected - wrongSelected) / correctSet.size);
  return {
    ratio,
    isCorrect: false,
    isPartial: ratio > 0,
  };
}

/**
 * Calculates full question points, streak updates, combined superpower multipliers, and next cooldowns.
 */
export function calculateQuestionScore(input: ScoreEvaluationInput): ScoreEvaluationResult {
  const now = input.now ?? new Date();
  const correctness = evaluateCorrectness(input.type, input.correctOptionIds, input.selectedOptionIds);

  const diffMult = input.difficulty
    ? GAME_CONFIG.scoring.difficultyMultipliers[input.difficulty]
    : 1.0;
  let basePoints = Math.round(GAME_CONFIG.scoring.basePoints * diffMult);
  if (input.type === "SHORT_ANSWER" && correctness.isCorrect) {
    // Exact-Hit Bonus (+50% base points) for nailing short-answer precision
    basePoints = Math.round(basePoints * 1.5);
  }

  let speedBonus = 0;
  if (input.timeLimitSeconds > 0 && correctness.ratio > 0) {
    const limitMs = input.timeLimitSeconds * 1000;
    const clampedResp = Math.max(0, input.responseTimeMs);
    const ratioRemaining = Math.max(0, (limitMs - clampedResp) / limitMs);
    speedBonus = Math.round(GAME_CONFIG.scoring.maxSpeedBonus * ratioRemaining);
  }

  const streakBoostActive = input.superpowerState.streakBoost.active;
  let newStreak: number;
  if (correctness.isCorrect) {
    const increment = streakBoostActive
      ? GAME_CONFIG.superpowers.STREAK_BOOST.streakBonusIncrement
      : 1;
    newStreak = input.currentStreak + increment;
  } else if (correctness.isPartial) {
    // Partial credit preserves streak without incrementing or breaking it
    newStreak = input.currentStreak;
  } else {
    newStreak = 0;
  }

  const activeSuperpowers = getActiveSuperpowerKeys(input.superpowerState, now);
  const superpowerMultiplier = getActivePointMultiplier(input.superpowerState, now);

  let streakMultiplier = 1.0;
  let pointsAwarded = 0;
  if (correctness.ratio > 0) {
    streakMultiplier = Math.min(
      GAME_CONFIG.scoring.maxStreakMultiplier,
      1.0 + GAME_CONFIG.scoring.streakStep * newStreak,
    );
    pointsAwarded = Math.round(
      correctness.ratio * (basePoints + speedBonus) * streakMultiplier * superpowerMultiplier,
    );
  }

  const nextSuperpowerState = tickSuperpowersAfterAnswer(input.superpowerState, now);

  return {
    ...correctness,
    basePoints,
    speedBonus,
    streakMultiplier,
    superpowerMultiplier,
    pointsAwarded,
    newStreak,
    activeSuperpowers,
    nextSuperpowerState,
  };
}
