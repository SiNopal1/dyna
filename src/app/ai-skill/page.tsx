import Link from "next/link";
import { Download, FileJson, Upload } from "lucide-react";
import { Card, Badge } from "@/components/ui/Card";
import { DYNA_AI_SKILL_FILENAME } from "@/lib/aiSkillContent";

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
              Dyna AI Question Generator Skill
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
            Download AI Skill (.md)
          </a>
        </div>
      </div>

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
          , and{" "}
          <code className="rounded bg-subtle px-1.5 py-0.5 font-mono text-xs text-ink">
            true_false
          </code>
          . Every question requires an{" "}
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
      </Card>
    </div>
  );
}
