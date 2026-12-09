"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { QuestionEditorForm, type QuestionFormInitialData } from "@/components/QuestionEditorForm";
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
        keywords: json.keywords || [],
      });
    }
    load();
  }, [id, qid]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href={`/banks/${id}`} className="text-sm font-medium text-slate-600 hover:text-slate-900">
        ← Back to Question Bank
      </Link>
      {error ? (
        <Card className="mt-4">
          <p className="text-sm text-red-700">{error}</p>
        </Card>
      ) : !initial ? (
        <div className="mt-4 text-sm text-slate-600">Loading question...</div>
      ) : (
        <QuestionEditorForm bankId={id} initial={initial} />
      )}
    </div>
  );
}
