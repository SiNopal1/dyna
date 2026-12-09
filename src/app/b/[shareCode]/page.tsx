import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Play, Swords } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge, Card } from "@/components/ui/Card";

export default async function SharedBankPage({
  params,
}: {
  params: Promise<{ shareCode: string }>;
}) {
  const { shareCode } = await params;
  const supabase = await createClient();

  const { data: bank } = await supabase.rpc("get_bank_by_share_code", {
    p_share_code: shareCode,
  });

  if (!bank) {
    notFound();
  }

  const tags: Array<{ slug: string; displayName: string }> = bank.tags || [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={bank.visibility === "PUBLIC" ? "emerald" : "amber"}>
            {bank.visibility}
          </Badge>
          <span className="text-xs text-slate-500">Created by {bank.authorLabel}</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold text-slate-950 sm:text-3xl">{bank.title}</h1>
        {bank.description && (
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{bank.description}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Badge tone="blue">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            {bank.questionCount} questions
          </Badge>
          {tags.map((t) => (
            <Badge key={t.slug} tone="slate">
              #{t.displayName}
            </Badge>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/play/${bank.id}?code=${encodeURIComponent(bank.shareCode)}`}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            Start Single-Player Quiz
          </Link>
          <Link
            href={`/pvp?bankId=${bank.id}&code=${encodeURIComponent(bank.shareCode)}`}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 hover:bg-slate-50"
          >
            <Swords className="h-4 w-4" aria-hidden="true" />
            Create 2P PvP Room
          </Link>
        </div>
      </Card>
    </div>
  );
}
