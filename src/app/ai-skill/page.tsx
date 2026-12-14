import Link from "next/link";
import { Download, FileJson, FlaskConical, Upload } from "lucide-react";
import { Card, Badge } from "@/components/ui/Card";
import {
  DYNA_AI_SKILL_FILENAME,
  DYNA_SHORT_ANSWER_SKILL_FILENAME,
} from "@/lib/aiSkillContent";

const SAMPLE_SCHEMA_JSON = `{
  "schemaVersion": "1.0.0",
  "bank": {
    "title": "Operating Systems: Process Scheduling",
    "description": "Practice pack covering CPU scheduling and deadlocks."
  },
  "questions": [
    {
      "type": "multiple_choice",
      "question": "Given $f(x) = x^2 e^x$, what is $f'(x)$?",
      "options": [
        { "id": "a", "text": "$2xe^x$" },
        { "id": "b", "text": "$e^x(x^2 + 2x)$" },
        { "id": "c", "text": "$x^2 e^{x-1}$" }
      ],
      "correctAnswers": ["b"],
      "explanation": "Applying the product rule gives $f'(x) = 2xe^x + x^2e^x = e^x(x^2 + 2x)$.",
      "difficulty": "medium"
    }
  ]
}`;

const SAMPLE_SHORT_ANSWER_JSON = `{
  "schemaVersion": "1.0.0",
  "bank": {
    "title": "Math & Concepts — Short Answer Pack",
    "description": "Short-answer-only pack (numbers & words) for Alchemist mode."
  },
  "questions": [
    {
      "type": "short_answer",
      "question": "Solve the linear system $2x + y = 11$ and $x - y = 1$.",
      "blanks": [
        { "id": "x", "label": "Value of $x$", "answer": 4 },
        { "id": "y", "label": "Value of $y$", "answer": 3 }
      ],
      "explanation": "Adding both equations gives $3x = 12 \\\\Rightarrow x = 4$, then $y = 4 - 1 = 3$.",
      "difficulty": "medium"
    },
    {
      "type": "short_answer",
      "question": "Name the longest side of a right triangle and the theorem $a^2 + b^2 = c^2$.",
      "blanks": [
        { "id": "side", "label": "Longest side", "answer": "Hypotenuse" },
        { "id": "thm", "label": "Theorem name", "answer": "Pythagorean theorem" }
      ],
      "explanation": "The side opposite the right angle is the hypotenuse, and $a^2 + b^2 = c^2$ is the Pythagorean theorem.",
      "difficulty": "easy"
    }
  ]
}`;

const STEPS = [
  {
    num: "01",
    title: "Download the AI Skill",
    body: (
      <>
        Click <strong>Download AI Skill (.md)</strong> to save{" "}
        <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
          {DYNA_AI_SKILL_FILENAME}
        </code>
        .
      </>
    ),
  },
  {
    num: "02",
    title: "Upload Skill + Study Material",
    body: "Attach the Skill file and your lecture PDF or slides to ChatGPT, Claude, or Gemini, and ask it to generate N questions.",
  },
  {
    num: "03",
    title: "Get Validated JSON Output",
    body: "The Skill instructs the AI to extract real concepts, avoid fabrication, write clear explanations, and output Schema v1.0.0 JSON.",
  },
  {
    num: "04",
    title: "Preview & Import into Dyna",
    body: (
      <>
        Open any of your question banks, click <strong>Import JSON</strong>, inspect the validated
        preview, and save.
      </>
    ),
  },
];

export default function AiSkillPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-xl border border-line bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
              Dyna AI Question Generator Skills
            </h1>
            <p className="mt-2.5 max-w-[62ch] text-sm leading-relaxed text-ink-secondary">
              Turn lecture slides, PDFs, or study notes into validated Dyna question packs using any
              AI chatbot you already use (ChatGPT, Claude, Gemini, etc.), with zero API keys or
              extra subscription cost.
            </p>
          </div>

          <a
            href="/api/v1/ai-skill/download"
            download={DYNA_AI_SKILL_FILENAME}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Quiz Skill (.md)
          </a>
        </div>
      </div>

      <Card className="mt-6 border-[#285d49] bg-[#102920]/35 light:border-[#b7d6cb] light:bg-[#e6f4ee]/60">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <FlaskConical className="h-5 w-5 text-[#4ade80] light:text-[#1d4738]" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-ink">
                Short-Answer Skill (Numbers &amp; Words · Multi-Blank)
              </h2>
              <Badge tone="emerald">New · Multi-Blank · Alchemist</Badge>
            </div>
            <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-ink-secondary">
              Generates <strong className="text-ink">short-answer-only</strong> packs with{" "}
              <strong className="text-ink">1 to 6 blanks per question</strong> that can be filled
              with <strong className="text-ink">either numbers OR words/short terms</strong>. Built
              for Dyna&apos;s <strong className="text-ink">Alchemist</strong> mode where closer
              numbers or near-miss spelling earn rarer potions and exact matches unlock the Mythic
              +50% bonus.
            </p>
            <p className="mt-2 text-xs text-ink-muted">
              File:{" "}
              <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-ink">
                {DYNA_SHORT_ANSWER_SKILL_FILENAME}
              </code>
            </p>
          </div>

          <a
            href="/api/v1/ai-skill/download?skill=short-answer"
            download={DYNA_SHORT_ANSWER_SKILL_FILENAME}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#285d49] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1f4a3a]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download Short-Answer Skill (.md)
          </a>
        </div>
      </Card>

      <Card className="mt-6">
        <h2 className="font-display text-xl font-bold text-ink">How the workflow works</h2>
        <ol className="mt-5 divide-y divide-line border-t border-line">
          {STEPS.map((step) => (
            <li key={step.num} className="grid gap-2 py-4 sm:grid-cols-12 sm:items-baseline">
              <span className="font-mono text-xs font-bold text-signal sm:col-span-2">
                Step {step.num}
              </span>
              <div className="sm:col-span-10">
                <p className="font-display text-base font-bold text-ink">{step.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-ink-secondary">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:bg-subtle"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Go to My Question Banks
          </Link>
        </div>
      </Card>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FileJson className="h-5 w-5 text-brand dark:text-[#93bce8]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">
              JSON Schema v1.0.0 Specification
            </h2>
          </div>
          <Badge tone="blue">schemaVersion: &quot;1.0.0&quot;</Badge>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
          Supported question types:{" "}
          <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            multiple_choice
          </code>
          ,{" "}
          <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            multiple_selection
          </code>
          ,{" "}
          <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            true_false
          </code>
          , and{" "}
          <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            short_answer
          </code>{" "}
          (1–6 <code className="rounded bg-subtle px-1 py-0.5 font-mono text-xs text-ink">blanks</code>, numbers or words). Every question requires an{" "}
          <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            explanation
          </code>
          . Math and scientific formulas are supported via LaTeX wrapped in{" "}
          <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            $...$
          </code>{" "}
          (or{" "}
          <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            $$...$$
          </code>{" "}
          for display equations), with backslashes double-escaped (
          <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            \\
          </code>
          ) in JSON.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg border border-line-strong bg-[#14171a] p-4 font-mono text-xs leading-relaxed text-[#f3f1eb]">
          <code>{SAMPLE_SCHEMA_JSON}</code>
        </pre>
        <p className="mt-5 font-display text-sm font-bold text-ink">
          Multi-Blank Short-Answer Example (Alchemist-Ready)
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg border border-line-strong bg-[#14171a] p-4 font-mono text-xs leading-relaxed text-[#f3f1eb]">
          <code>{SAMPLE_SHORT_ANSWER_JSON}</code>
        </pre>
      </Card>
    </div>
  );
}
