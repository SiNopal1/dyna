import Link from "next/link";
import { Download, FileJson, Sparkles, Upload } from "lucide-react";
import { Card, Badge } from "@/components/ui/Card";
import { DYNA_AI_SKILL_FILENAME } from "@/lib/aiSkillContent";

const SAMPLE_SCHEMA_JSON = `{
  "schemaVersion": "1.0.0",
  "bank": {
    "title": "Operating Systems — Process Scheduling",
    "description": "Practice pack covering CPU scheduling and deadlocks.",
    "keywords": ["operating-systems", "scheduling"]
  },
  "questions": [
    {
      "type": "multiple_choice",
      "question": "Which algorithm minimizes average waiting time for known burst times?",
      "options": [
        { "id": "a", "text": "FCFS" },
        { "id": "b", "text": "Shortest Job First (SJF)" },
        { "id": "c", "text": "Round Robin" }
      ],
      "correctAnswers": ["b"],
      "explanation": "SJF executes shorter jobs first, minimizing cumulative wait time.",
      "keywords": ["sjf", "scheduling"],
      "difficulty": "medium"
    }
  ]
}`;

export default function AiSkillPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Badge tone="blue" className="mb-3">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Zero API Cost · Platform-Independent
          </Badge>
          <h1 className="text-3xl font-bold text-slate-950">Dyna AI Question Generator Skill</h1>
          <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-slate-600">
            Turn lecture slides, PDFs, or study notes into validated Dyna question packs using any
            AI chatbot you already use (ChatGPT, Claude, Gemini, etc.)—without connecting or paying
            for an AI API key.
          </p>
        </div>

        <a
          href="/api/v1/ai-skill/download"
          download={DYNA_AI_SKILL_FILENAME}
          className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Download AI Skill (.md)
        </a>
      </div>

      <Card className="mt-8">
        <h2 className="text-lg font-bold text-slate-900">How the Workflow Works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2">
          <li className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-bold uppercase tracking-wide text-blue-700">Step 1</span>
            <p className="mt-1 font-semibold text-slate-900">Download the AI Skill</p>
            <p className="mt-1 text-sm text-slate-600">
              Click <strong>Download AI Skill (.md)</strong> to save{" "}
              <code className="rounded bg-slate-200 px-1 py-0.5 text-xs">
                {DYNA_AI_SKILL_FILENAME}
              </code>
              .
            </p>
          </li>
          <li className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-bold uppercase tracking-wide text-blue-700">Step 2</span>
            <p className="mt-1 font-semibold text-slate-900">Upload Skill + Study Material</p>
            <p className="mt-1 text-sm text-slate-600">
              Attach the Skill file and your lecture PDF/notes to your AI chatbot, and ask it to
              generate N questions.
            </p>
          </li>
          <li className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-bold uppercase tracking-wide text-blue-700">Step 3</span>
            <p className="mt-1 font-semibold text-slate-900">Get Validated JSON Output</p>
            <p className="mt-1 text-sm text-slate-600">
              The Skill instructs the AI to extract concepts, avoid fabrication, write explanations,
              and output a Schema v1.0.0 JSON file.
            </p>
          </li>
          <li className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <span className="text-xs font-bold uppercase tracking-wide text-blue-700">Step 4</span>
            <p className="mt-1 font-semibold text-slate-900">Preview &amp; Import into Dyna</p>
            <p className="mt-1 text-sm text-slate-600">
              Open any of your question banks, click <strong>Import JSON</strong>, review the
              validated preview, and confirm.
            </p>
          </li>
        </ol>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            Go to My Question Banks
          </Link>
        </div>
      </Card>

      <Card className="mt-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileJson className="h-5 w-5 text-blue-700" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">JSON Schema v1.0.0 Specification</h2>
          </div>
          <Badge tone="slate">schemaVersion: &quot;1.0.0&quot;</Badge>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          Supported question types: <code className="font-mono text-xs">multiple_choice</code>,{" "}
          <code className="font-mono text-xs">multiple_selection</code>, and{" "}
          <code className="font-mono text-xs">true_false</code>. Every question requires an{" "}
          <code className="font-mono text-xs">explanation</code> and at least one{" "}
          <code className="font-mono text-xs">keyword</code>.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-lg bg-slate-950 p-4 text-xs leading-relaxed text-slate-100">
          <code>{SAMPLE_SCHEMA_JSON}</code>
        </pre>
      </Card>
    </div>
  );
}
