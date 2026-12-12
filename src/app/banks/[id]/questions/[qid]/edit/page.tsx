"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  QuestionEditorForm,
  type QuestionFormInitialData,
} from "@/components/QuestionEditorForm";
import { Card } from "@/components/ui/Card";

export default function EditQuestionPage() {
  const { id, qid } = useParams<{ id: string; qid: string }>();
  const [initial, setInitial] = useState<QuestionFormInitialData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/v1/banks/${id}/questions/${qid}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not load question");
        return;
      }
      setInitial({
        id: json.id,
        type: json.type,
        prompt: json.prompt,
        options: json.options,
        correctOptionIds: json.correctOptionIds,
        explanation: json.explanation,
        difficulty: json.difficulty || "",
      });
    }
    load();
  }, [id, qid]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link
        href={`/banks/${id}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Question Bank
      </Link>
      {error ? (
        <Card className="mt-4">
          <p className="text-sm text-[#b91c1c] dark:text-[#fca5a5]">{error}</p>
        </Card>
      ) : !initial ? (
        <Card className="mt-4 py-10 text-center text-sm text-ink-secondary">
          Loading question...
        </Card>
      ) : (
        <QuestionEditorForm bankId={id} initial={initial} />
      )}
    </div>
  );
}
