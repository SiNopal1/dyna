"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { QuestionEditorForm } from "@/components/QuestionEditorForm";

export default function NewQuestionPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href={`/banks/${id}`} className="text-sm font-medium text-slate-600 hover:text-slate-900">
        ← Back to Question Bank
      </Link>
      <QuestionEditorForm bankId={id} />
    </div>
  );
}
