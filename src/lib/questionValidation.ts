import { z } from "zod";
import { parseBlankKeyValue } from "@/lib/game-engine/scoring";

export const QuestionPayloadSchema = z.object({
  type: z.enum(["MULTIPLE_CHOICE", "MULTIPLE_SELECTION", "TRUE_FALSE", "SHORT_ANSWER"]),
  prompt: z.string().trim().min(3, "Question prompt must be at least 3 characters").max(2000),
  options: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(32),
        text: z.string().trim().min(1, "Option text cannot be empty").max(500),
      }),
    )
    .min(1)
    .max(8),
  correctOptionIds: z.array(z.string().trim().min(1)).min(1),
  explanation: z.string().trim().min(5, "Explanation must be at least 5 characters").max(3000),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).nullable().optional(),
});

export function validateQuestionDomain(data: z.infer<typeof QuestionPayloadSchema>): string | null {
  const optIds = new Set(data.options.map((o) => o.id));
  if (optIds.size !== data.options.length) return "Option IDs must be unique.";

  if (data.type === "SHORT_ANSWER") {
    if (data.options.length < 1 || data.options.length > 6) {
      return "Short Answer questions require between 1 and 6 blanks.";
    }
    if (data.correctOptionIds.length !== data.options.length) {
      return "Short Answer questions must provide one target answer per blank.";
    }
    const seenBlankIds = new Set<string>();
    for (const entry of data.correctOptionIds) {
      const parsed = parseBlankKeyValue(entry);
      if (!parsed) {
        return "Short Answer targets must use '<blankId>:<answer>' format.";
      }
      if (!optIds.has(parsed.id)) {
        return `Short Answer target references unknown blank "${parsed.id}".`;
      }
      if (seenBlankIds.has(parsed.id)) {
        return `Duplicate target for blank "${parsed.id}".`;
      }
      const val = parsed.rawValue.trim();
      if (val.length < 1 || val.length > 200) {
        return `Target answer for blank "${parsed.id}" must be between 1 and 200 characters.`;
      }
      seenBlankIds.add(parsed.id);
    }
    return null;
  }

  if (data.options.length < 2) {
    return `${data.type} requires at least 2 options.`;
  }
  for (const cid of data.correctOptionIds) {
    if (!optIds.has(cid)) return "Correct answer references an unknown option.";
  }
  if (data.type === "TRUE_FALSE" && data.options.length !== 2) {
    return "TRUE_FALSE must have exactly 2 options.";
  }
  if (
    (data.type === "MULTIPLE_CHOICE" || data.type === "TRUE_FALSE") &&
    data.correctOptionIds.length !== 1
  ) {
    return `${data.type} must have exactly 1 correct answer.`;
  }
  if (data.type === "MULTIPLE_SELECTION") {
    if (data.options.length < 3) return "Multiple Selection requires at least 3 options.";
    if (data.correctOptionIds.length >= data.options.length) {
      return "Multiple Selection must leave at least 1 incorrect distractor.";
    }
  }
  return null;
}
