import { z } from "zod";
import type { Difficulty, QuestionType } from "./gameConfig";

export const QUESTION_IMPORT_SCHEMA_VERSION = "1.0.0" as const;
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_IMPORT_QUESTIONS = 200;

export const ImportOptionSchema = z.object({
  id: z.string().trim().min(1, "Option id cannot be empty").max(32),
  text: z.string().trim().min(1, "Option text cannot be empty").max(500),
});

export const ImportQuestionSchema = z.object({
  type: z.enum(["multiple_choice", "multiple_selection", "true_false"], {
    errorMap: () => ({
      message: "type must be one of: multiple_choice, multiple_selection, true_false",
    }),
  }),
  question: z
    .string()
    .trim()
    .min(3, "Question prompt must be at least 3 characters")
    .max(2000, "Question prompt must be at most 2000 characters"),
  options: z.array(ImportOptionSchema).optional(),
  correctAnswers: z
    .array(z.string().trim().min(1))
    .min(1, "correctAnswers must contain at least one option id"),
  explanation: z
    .string()
    .trim()
    .min(5, "Explanation must be at least 5 characters (learning feedback is required)")
    .max(3000),
  keywords: z
    .array(z.string().trim().min(1, "Keyword cannot be empty").max(50))
    .min(1, "Provide at least 1 keyword/tag")
    .max(10, "At most 10 keywords allowed per question"),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
});

export const QuestionImportFileSchema = z.object({
  schemaVersion: z.literal(QUESTION_IMPORT_SCHEMA_VERSION, {
    errorMap: () => ({
      message: `Unsupported or missing schemaVersion. Expected "${QUESTION_IMPORT_SCHEMA_VERSION}".`,
    }),
  }),
  bank: z
    .object({
      title: z.string().trim().min(3).max(140).optional(),
      description: z.string().trim().max(1000).optional(),
      keywords: z.array(z.string().trim().min(1).max(50)).max(15).optional(),
    })
    .optional(),
  questions: z
    .array(ImportQuestionSchema)
    .min(1, "questions array must contain at least 1 question")
    .max(MAX_IMPORT_QUESTIONS, `At most ${MAX_IMPORT_QUESTIONS} questions per import`),
});

export interface NormalizedImportQuestion {
  index: number;
  type: QuestionType;
  prompt: string;
  options: Array<{ id: string; text: string }>;
  correctOptionIds: string[];
  explanation: string;
  keywords: string[];
  difficulty: Difficulty | null;
  contentHash: string;
  isDuplicateInFile: boolean;
  isDuplicateInBank: boolean;
}

export interface ImportValidationError {
  path: string;
  message: string;
}

export interface ImportValidationResult {
  valid: boolean;
  errors: ImportValidationError[];
  bankMeta?: {
    title?: string;
    description?: string;
    keywords: string[];
  };
  questions: NormalizedImportQuestion[];
  duplicateCount: number;
}

export function normalizePromptForHash(type: QuestionType, prompt: string): string {
  const clean = prompt.trim().toLowerCase().replace(/\s+/g, " ");
  return `${type}::${clean}`;
}

export function computeFastHash(input: string): string {
  // Deterministic FNV-1a 64-bit hex fingerprint (pure JS, works in browser & server)
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}

export function normalizeKeyword(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-_]/g, "");
}

function mapType(raw: "multiple_choice" | "multiple_selection" | "true_false"): QuestionType {
  if (raw === "multiple_choice") return "MULTIPLE_CHOICE";
  if (raw === "multiple_selection") return "MULTIPLE_SELECTION";
  return "TRUE_FALSE";
}

function mapDifficulty(raw?: "easy" | "medium" | "hard"): Difficulty | null {
  if (!raw) return null;
  if (raw === "easy") return "EASY";
  if (raw === "medium") return "MEDIUM";
  return "HARD";
}

/**
 * Validates raw JSON text against Dyna Question Import Schema v1.0.0,
 * returning structured field-level errors and duplicate detection flags.
 */
export function validateQuestionImportJson(
  rawJsonText: string,
  existingBankHashes: Set<string> = new Set(),
): ImportValidationResult {
  if (rawJsonText.length > MAX_IMPORT_BYTES) {
    return {
      valid: false,
      errors: [{ path: "file", message: `File exceeds maximum size of ${MAX_IMPORT_BYTES / (1024 * 1024)} MB.` }],
      questions: [],
      duplicateCount: 0,
    };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawJsonText);
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Syntax error";
    return {
      valid: false,
      errors: [{ path: "json", message: `Invalid JSON syntax: ${detail}` }],
      questions: [],
      duplicateCount: 0,
    };
  }

  const parsed = QuestionImportFileSchema.safeParse(parsedRaw);
  if (!parsed.success) {
    const errors: ImportValidationError[] = parsed.error.issues.map((issue) => ({
      path: issue.path.length ? issue.path.join(".") : "root",
      message: issue.message,
    }));
    return { valid: false, errors, questions: [], duplicateCount: 0 };
  }

  const errors: ImportValidationError[] = [];
  const normalizedQuestions: NormalizedImportQuestion[] = [];
  const seenHashes = new Set<string>();
  let duplicateCount = 0;

  parsed.data.questions.forEach((q, idx) => {
    const type = mapType(q.type);
    const prefix = `questions[${idx}]`;

    let options: Array<{ id: string; text: string }>;
    if (type === "TRUE_FALSE") {
      options =
        q.options && q.options.length > 0
          ? q.options.map((o) => ({ id: o.id.toLowerCase(), text: o.text }))
          : [
              { id: "true", text: "True" },
              { id: "false", text: "False" },
            ];
      if (options.length !== 2) {
        errors.push({
          path: `${prefix}.options`,
          message: "true_false questions must have exactly 2 options (true and false).",
        });
      }
    } else {
      if (!q.options || q.options.length < (type === "MULTIPLE_SELECTION" ? 3 : 2)) {
        errors.push({
          path: `${prefix}.options`,
          message:
            type === "MULTIPLE_SELECTION"
              ? "multiple_selection questions require at least 3 options."
              : "multiple_choice questions require at least 2 options.",
        });
        return;
      }
      if (q.options.length > 8) {
        errors.push({ path: `${prefix}.options`, message: "At most 8 options allowed." });
        return;
      }
      options = q.options;
    }

    // Ensure unique option IDs
    const optIds = new Set<string>();
    for (const opt of options) {
      if (optIds.has(opt.id)) {
        errors.push({
          path: `${prefix}.options`,
          message: `Duplicate option id "${opt.id}". Option IDs must be unique.`,
        });
      }
      optIds.add(opt.id);
    }

    const correctIds =
      type === "TRUE_FALSE"
        ? q.correctAnswers.map((c) => c.toLowerCase())
        : [...new Set(q.correctAnswers)];

    for (const cid of correctIds) {
      if (!optIds.has(cid)) {
        errors.push({
          path: `${prefix}.correctAnswers`,
          message: `Correct answer id "${cid}" does not match any option id (${[...optIds].join(", ")}).`,
        });
      }
    }

    if ((type === "MULTIPLE_CHOICE" || type === "TRUE_FALSE") && correctIds.length !== 1) {
      errors.push({
        path: `${prefix}.correctAnswers`,
        message: `${q.type} must have exactly 1 correct answer.`,
      });
    }

    if (type === "MULTIPLE_SELECTION" && correctIds.length >= options.length) {
      errors.push({
        path: `${prefix}.correctAnswers`,
        message: "multiple_selection must include at least 1 incorrect distractor option.",
      });
    }

    const cleanKeywords = [...new Set(q.keywords.map(normalizeKeyword).filter(Boolean))];
    if (cleanKeywords.length === 0) {
      errors.push({
        path: `${prefix}.keywords`,
        message: "Keywords must contain valid alphanumeric characters.",
      });
    }

    const contentHash = computeFastHash(normalizePromptForHash(type, q.question));
    const isDuplicateInFile = seenHashes.has(contentHash);
    const isDuplicateInBank = existingBankHashes.has(contentHash);
    if (isDuplicateInFile || isDuplicateInBank) duplicateCount += 1;
    seenHashes.add(contentHash);

    normalizedQuestions.push({
      index: idx,
      type,
      prompt: q.question,
      options,
      correctOptionIds: correctIds,
      explanation: q.explanation,
      keywords: cleanKeywords,
      difficulty: mapDifficulty(q.difficulty),
      contentHash,
      isDuplicateInFile,
      isDuplicateInBank,
    });
  });

  const bankKeywords = parsed.data.bank?.keywords
    ? [...new Set(parsed.data.bank.keywords.map(normalizeKeyword).filter(Boolean))]
    : [];

  return {
    valid: errors.length === 0,
    errors,
    bankMeta: parsed.data.bank
      ? {
          title: parsed.data.bank.title,
          description: parsed.data.bank.description,
          keywords: bankKeywords,
        }
      : undefined,
    questions: errors.length === 0 ? normalizedQuestions : [],
    duplicateCount,
  };
}
