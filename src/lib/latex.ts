import katex from "katex";

export type LatexSegment =
  | { type: "text"; content: string }
  | { type: "inline-math"; content: string }
  | { type: "block-math"; content: string };

/**
 * Splits text into plain text, inline math (`$...$`), and display math (`$$...$$`).
 * Supports `\$` outside math to emit a literal `$`, and falls back to plain text
 * for unclosed or empty delimiters.
 */
export function parseLatexSegments(input: string): LatexSegment[] {
  if (!input) return [];

  const segments: LatexSegment[] = [];
  let textBuffer = "";
  let i = 0;

  const flushText = () => {
    if (textBuffer.length > 0) {
      segments.push({ type: "text", content: textBuffer });
      textBuffer = "";
    }
  };

  while (i < input.length) {
    // Escaped literal dollar sign outside math
    if (input[i] === "\\" && input[i + 1] === "$") {
      textBuffer += "$";
      i += 2;
      continue;
    }

    if (input[i] !== "$") {
      textBuffer += input[i];
      i += 1;
      continue;
    }

    // Block math: $$ ... $$
    if (input[i + 1] === "$") {
      let j = i + 2;
      let closeIdx = -1;

      while (j < input.length) {
        if (input[j] === "\\" && j + 1 < input.length) {
          j += 2;
          continue;
        }
        if (input[j] === "$" && input[j + 1] === "$") {
          closeIdx = j;
          break;
        }
        j += 1;
      }

      if (closeIdx !== -1) {
        const inner = input.slice(i + 2, closeIdx).trim();
        if (inner.length > 0) {
          flushText();
          segments.push({ type: "block-math", content: inner });
          i = closeIdx + 2;
          continue;
        }
      }

      // Unclosed or empty `$$` -> treat as literal text
      textBuffer += "$$";
      i += 2;
      continue;
    }

    // Inline math: $ ... $
    let j = i + 1;
    let closeIdx = -1;

    while (j < input.length) {
      if (input[j] === "\\" && j + 1 < input.length) {
        j += 2;
        continue;
      }
      if (input[j] === "\n" && input[j + 1] === "\n") {
        break;
      }
      if (input[j] === "$") {
        closeIdx = j;
        break;
      }
      j += 1;
    }

    if (closeIdx !== -1) {
      const inner = input.slice(i + 1, closeIdx).trim();
      if (inner.length > 0) {
        flushText();
        segments.push({ type: "inline-math", content: inner });
        i = closeIdx + 1;
        continue;
      }
    }

    // Unclosed or empty `$` -> treat as literal text
    textBuffer += "$";
    i += 1;
  }

  flushText();
  return segments;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Renders a LaTeX expression to KaTeX HTML safely without throwing on invalid syntax.
 */
export function renderLatexHtml(latex: string, displayMode = false): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      trust: false,
    });
  } catch {
    return escapeHtml(displayMode ? `$$${latex}$$` : `$${latex}$`);
  }
}
