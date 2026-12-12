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

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:py-16">
      <Card className="shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={bank.visibility === "PUBLIC" ? "emerald" : "amber"}>
            {bank.visibility}
          </Badge>
          <span className="text-xs font-medium text-ink-muted">
            Created by {bank.authorLabel}
          </span>
        </div>

        <h1 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">{bank.title}</h1>
        {bank.description && (
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{bank.description}</p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Badge tone="blue">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            {bank.questionCount} questions
          </Badge>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-line pt-6 sm:flex-row">
          <Link
            href={`/play/${bank.id}?code=${encodeURIComponent(bank.shareCode)}`}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-hover"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            Start Single-Player Quiz
          </Link>
          <Link
            href={`/pvp?bankId=${bank.id}&code=${encodeURIComponent(bank.shareCode)}`}
            className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-5 text-sm font-semibold text-ink transition-colors hover:border-signal hover:bg-signal-soft hover:text-signal"
          >
            <Swords className="h-4 w-4" aria-hidden="true" />
            Create 2P PvP Room
          </Link>
        </div>
      </Card>
    </div>
  );
}
