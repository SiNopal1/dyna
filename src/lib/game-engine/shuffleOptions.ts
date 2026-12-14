/**
 * Hashes a string seed into an unsigned 32-bit integer using FNV-1a.
 */
function hashSeed(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Mulberry32 deterministic PRNG returning floats in [0, 1).
 */
function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ShuffleableQuestion {
  id?: string;
  type?: string | null;
  options?: Array<{ id: string; text: string }> | null;
}

/**
 * Returns a shallow copy of the question with its multiple-choice options
 * deterministically shuffled for the given seed (e.g. `${sessionId}:${question.id}`).
 * True/False questions keep their canonical order.
 */
export function shuffleQuestionOptions<T extends ShuffleableQuestion>(
  question: T,
  seed: string,
): T {
  if (
    !question ||
    !Array.isArray(question.options) ||
    question.options.length <= 1 ||
    question.type === "TRUE_FALSE" ||
    question.type === "SHORT_ANSWER"
  ) {
    return question;
  }

  const nextOptions = [...question.options];
  const rand = createPrng(hashSeed(seed));
  for (let i = nextOptions.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [nextOptions[i], nextOptions[j]] = [nextOptions[j], nextOptions[i]];
  }

  return {
    ...question,
    options: nextOptions,
  };
}
