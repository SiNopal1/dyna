import { describe, expect, it } from "vitest";
import { shuffleQuestionOptions } from "../shuffleOptions";

const SAMPLE_MC = {
  id: "q-123",
  type: "MULTIPLE_CHOICE" as const,
  prompt: "1 + 1 = ...",
  options: [
    { id: "a", text: "2" },
    { id: "b", text: "3" },
    { id: "c", text: "4" },
    { id: "d", text: "5" },
  ],
};

describe("shuffleQuestionOptions", () => {
  it("preserves all options without mutating the original question", () => {
    const originalOrder = SAMPLE_MC.options.map((o) => o.id);
    const shuffled = shuffleQuestionOptions(SAMPLE_MC, "session-1:q-123");

    expect(SAMPLE_MC.options.map((o) => o.id)).toEqual(originalOrder);
    expect(shuffled.options).toHaveLength(4);
    expect(shuffled.options.map((o) => o.id).sort()).toEqual(["a", "b", "c", "d"]);
    expect(shuffled.options.find((o) => o.id === "a")?.text).toBe("2");
  });

  it("produces deterministic order for the same seed and varies across seeds", () => {
    const first = shuffleQuestionOptions(SAMPLE_MC, "session-alpha:q-123");
    const repeat = shuffleQuestionOptions(SAMPLE_MC, "session-alpha:q-123");
    expect(first.options).toEqual(repeat.options);

    const orders = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      const res = shuffleQuestionOptions(SAMPLE_MC, `session-${i}:q-123`);
      orders.add(res.options.map((o) => o.id).join(","));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it("shuffles MULTIPLE_SELECTION options as well", () => {
    const multi = {
      id: "q-multi",
      type: "MULTIPLE_SELECTION" as const,
      options: [
        { id: "a", text: "One" },
        { id: "b", text: "Two" },
        { id: "c", text: "Three" },
        { id: "d", text: "Four" },
      ],
    };
    const orders = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      orders.add(
        shuffleQuestionOptions(multi, `session-${i}:q-multi`)
          .options.map((o) => o.id)
          .join(","),
      );
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  it("keeps TRUE_FALSE options in canonical order", () => {
    const tf = {
      id: "q-tf",
      type: "TRUE_FALSE" as const,
      options: [
        { id: "true", text: "True" },
        { id: "false", text: "False" },
      ],
    };
    const res = shuffleQuestionOptions(tf, "session-1:q-tf");
    expect(res.options).toEqual(tf.options);
  });

  it("keeps SHORT_ANSWER blanks in canonical order", () => {
    const sa = {
      id: "q-sa",
      type: "SHORT_ANSWER" as const,
      options: [
        { id: "x", text: "Value of $x$" },
        { id: "y", text: "Value of $y$" },
        { id: "z", text: "Value of $z$" },
      ],
    };
    const res = shuffleQuestionOptions(sa, "session-99:q-sa");
    expect(res.options).toEqual(sa.options);
  });
});
