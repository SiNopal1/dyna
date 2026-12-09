import { z } from "zod";

export const QuestionPayloadSchema = z.object({
  type: z.enum(["MULTIPLE_CHOICE", "MULTIPLE_SELECTION", "TRUE_FALSE"]),
  prompt: z.string().trim().min(3, "Question prompt must be at least 3 characters").max(2000),
  options: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(32),
        text: z.string().trim().min(1, "Option text cannot be empty").max(500),
      }),
    )
    .min(2)
    .max(8),
  correctOptionIds: z.array(z.string().trim().min(1)).min(1),
  explanation: z.string().trim().min(5, "Explanation must be at least 5 characters").max(3000),
  difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).nullable().optional(),
  keywords: z.array(z.string().trim().min(1).max(50)).max(10).default([]),
});

export function validateQuestionDomain(data: z.infer<typeof QuestionPayloadSchema>): string | null {
  const optIds = new Set(data.options.map((o) => o.id));
  if (optIds.size !== data.options.length) return "Option IDs must be unique.";
  for (const cid of data.correctOptionIds) {
    if (!optIds.has(cid)) return "Correct answer references an unknown option.";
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
