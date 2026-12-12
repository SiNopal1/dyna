"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Globe, Link2, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function NewBankPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"PRIVATE" | "PUBLIC" | "UNLISTED">("PRIVATE");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/v1/banks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, visibility }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to create question bank");
        return;
      }
      router.push(`/banks/${json.id}`);
    } catch {
      setError("Network error while creating question bank.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Dashboard
      </Link>

      <Card className="mt-4 shadow-sm">
        <h1 className="font-display text-2xl font-bold text-ink">Create Question Bank</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Set a title, optional description, and visibility for your new question bank.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3.5 py-2.5 text-sm text-[#991b1b] dark:border-[#7f1d1d] dark:bg-[#2d1215] dark:text-[#fca5a5]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="title" className="block text-sm font-semibold text-ink">
              Title <span className="text-[#b91c1c]">*</span>
            </label>
            <input
              id="title"
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Operating Systems: Concurrency & Deadlocks"
              className="dyna-input mt-1.5 min-h-11 px-3.5 py-2"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-semibold text-ink">
              Description <span className="font-normal text-ink-muted">(optional)</span>
            </label>
            <textarea
              id="description"
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What concepts or exam topics does this bank cover?"
              className="dyna-input mt-1.5 px-3.5 py-2.5"
            />
          </div>

          <fieldset>
            <legend className="text-sm font-semibold text-ink">Visibility</legend>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
              {[
                {
                  value: "PRIVATE" as const,
                  label: "Private",
                  desc: "Only you can access.",
                  icon: Lock,
                },
                {
                  value: "UNLISTED" as const,
                  label: "Unlisted",
                  desc: "Anyone with link can play.",
                  icon: Link2,
                },
                {
                  value: "PUBLIC" as const,
                  label: "Public",
                  desc: "Listed in Public Banks.",
                  icon: Globe,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const selected = visibility === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex flex-col rounded-lg border p-3.5 transition-colors ${
                      selected
                        ? "border-brand bg-brand-soft ring-1 ring-brand"
                        : "border-line-strong bg-surface hover:bg-subtle"
                    }`}
                  >
                    <input
                      type="radio"
                      name="visibility"
                      value={opt.value}
                      checked={selected}
                      onChange={() => setVisibility(opt.value)}
                      className="sr-only"
                    />
                    <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
                      <Icon
                        className={`h-4 w-4 ${selected ? "text-brand dark:text-[#93bce8]" : "text-ink-muted"}`}
                        aria-hidden="true"
                      />
                      {opt.label}
                    </span>
                    <span className="mt-1 text-xs text-ink-secondary">{opt.desc}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex items-center justify-end gap-3 border-t border-line pt-5">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-4 text-sm font-semibold text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
            >
              Cancel
            </Link>
            <Button type="submit" disabled={saving}>
              {saving ? "Creating..." : "Create Question Bank"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
