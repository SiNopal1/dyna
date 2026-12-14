import { describe, expect, it } from "vitest";
import { parseLatexSegments, renderLatexHtml } from "@/lib/latex";
import { DYNA_AI_SKILL_MARKDOWN } from "@/lib/aiSkillContent";
import { validateQuestionImportJson } from "@/lib/game-engine/questionImportSchema";

describe("parseLatexSegments", () => {
  it("returns plain text when no dollar delimiters exist", () => {
    expect(parseLatexSegments("What is the time complexity of binary search?")).toEqual([
      { type: "text", content: "What is the time complexity of binary search?" },
    ]);
  });

  it("parses inline $...$ expressions mixed with text", () => {
    expect(parseLatexSegments("Find $f'(x)$ when $f(x) = x^2 + 1$.")).toEqual([
      { type: "text", content: "Find " },
      { type: "inline-math", content: "f'(x)" },
      { type: "text", content: " when " },
      { type: "inline-math", content: "f(x) = x^2 + 1" },
      { type: "text", content: "." },
    ]);
  });

  it("parses display $$...$$ math blocks", () => {
    expect(parseLatexSegments("Integral:\n$$\\int_0^1 x^2\\,dx = \\frac{1}{3}$$\nDone.")).toEqual([
      { type: "text", content: "Integral:\n" },
      { type: "block-math", content: "\\int_0^1 x^2\\,dx = \\frac{1}{3}" },
      { type: "text", content: "\nDone." },
    ]);
  });

  it("treats \\$ outside math as a literal dollar sign", () => {
    expect(parseLatexSegments("The item costs \\$50 and grows by $x^2$.")).toEqual([
      { type: "text", content: "The item costs $50 and grows by " },
      { type: "inline-math", content: "x^2" },
      { type: "text", content: "." },
    ]);
  });

  it("preserves escaped \\$ inside math delimiters", () => {
    expect(parseLatexSegments("Total is $\\$x + \\$y$.")).toEqual([
      { type: "text", content: "Total is " },
      { type: "inline-math", content: "\\$x + \\$y" },
      { type: "text", content: "." },
    ]);
  });

  it("falls back to plain text for unclosed or empty delimiters", () => {
    expect(parseLatexSegments("Price is $50 total.")).toEqual([
      { type: "text", content: "Price is $50 total." },
    ]);
    expect(parseLatexSegments("Empty $$ delimiters.")).toEqual([
      { type: "text", content: "Empty $$ delimiters." },
    ]);
  });

  it("does not match inline $ across blank paragraph breaks", () => {
    expect(parseLatexSegments("First $a\n\nSecond b$")).toEqual([
      { type: "text", content: "First $a\n\nSecond b$" },
    ]);
  });
});

describe("renderLatexHtml", () => {
  it("renders valid LaTeX to KaTeX HTML", () => {
    const html = renderLatexHtml("\\frac{1}{2}");
    expect(html).toContain("katex");
  });

  it("does not throw on malformed LaTeX", () => {
    const html = renderLatexHtml("\\frac{1}{");
    expect(typeof html).toBe("string");
    expect(html.length).toBeGreaterThan(0);
  });
});

describe("DYNA_AI_SKILL_MARKDOWN LaTeX examples", () => {
  it("contains a valid Dyna Schema v1.0.0 JSON example with LaTeX", () => {
    const marker = "## 10. Complete Valid Examples";
    const sectionIdx = DYNA_AI_SKILL_MARKDOWN.indexOf(marker);
    expect(sectionIdx).toBeGreaterThan(-1);

    const section = DYNA_AI_SKILL_MARKDOWN.slice(sectionIdx);
    const match = section.match(/```json\s*\n([\s\S]*?)\n```/);
    expect(match).not.toBeNull();

    const jsonText = match![1];
    const parsed = JSON.parse(jsonText) as { questions: Array<{ question: string }> };
    expect(parsed.questions.length).toBe(3);

    const validation = validateQuestionImportJson(jsonText);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);
    expect(validation.questions.some((q) => q.prompt.includes("$"))).toBe(true);
    expect(validation.questions.some((q) => q.prompt.includes("\\ln(x)"))).toBe(true);
  });
});
