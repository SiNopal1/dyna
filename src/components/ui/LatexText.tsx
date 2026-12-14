import { parseLatexSegments, renderLatexHtml } from "@/lib/latex";

interface LatexTextProps {
  text: string;
  className?: string;
  inline?: boolean;
}

/**
 * Renders plain text mixed with `$...$` (inline) and `$$...$$` (display) LaTeX expressions.
 * Hook-free so it works identically in both Server and Client Components.
 */
export function LatexText({ text, className, inline = false }: LatexTextProps) {
  if (!text.includes("$")) {
    return className ? <span className={className}>{text}</span> : <>{text}</>;
  }

  const segments = parseLatexSegments(text);

  return (
    <span className={className}>
      {segments.map((seg, idx) => {
        if (seg.type === "text") {
          return <span key={idx}>{seg.content}</span>;
        }
        if (seg.type === "block-math" && !inline) {
          return (
            <span
              key={idx}
              className="dyna-latex-block my-1.5 block overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: renderLatexHtml(seg.content, true) }}
            />
          );
        }
        return (
          <span
            key={idx}
            className="dyna-latex-inline"
            dangerouslySetInnerHTML={{ __html: renderLatexHtml(seg.content, false) }}
          />
        );
      })}
    </span>
  );
}
