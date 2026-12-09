"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Globe, Link2, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function NewBankPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [keywordsText, setKeywordsText] = useState("");
  const [visibility, setVisibility] = useState<"PRIVATE" | "PUBLIC" | "UNLISTED">("PRIVATE");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const keywords = keywordsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/v1/banks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, visibility, keywords }),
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
      <Link href="/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">
        ← Back to Dashboard
      </Link>
      <Card className="mt-4">
        <h1 className="text-2xl font-bold text-slate-950">Create Question Bank</h1>
        <p className="mt-1 text-sm text-slate-600">
          Organize your bank freely using custom keywords instead of rigid folders.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-slate-800">
              Title <span className="text-red-600">*</span>
            </label>
            <input
              id="title"
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Operating Systems — Concurrency & Deadlocks"
              className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-slate-800">
              Description (optional)
            </label>
            <textarea
              id="description"
              rows={3}
              maxLength={1000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What concepts or exam topics does this bank cover?"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="keywords" className="block text-sm font-medium text-slate-800">
              Keywords / Tags (comma-separated)
            </label>
            <input
              id="keywords"
              type="text"
              value={keywordsText}
              onChange={(e) => setKeywordsText(e.target.value)}
              placeholder="e.g., operating-systems, concurrency, midterm"
              className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-slate-800">Visibility</legend>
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
                  desc: "Listed in Explore.",
                  icon: Globe,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const selected = visibility === opt.value;
                return (
                  <label
                    key={opt.value}
                    className={`flex cursor-pointer flex-col rounded-lg border p-3 ${
                      selected
                        ? "border-blue-700 bg-blue-50/70"
                        : "border-slate-200 bg-white hover:bg-slate-50"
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
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {opt.label}
                    </span>
                    <span className="mt-1 text-xs text-slate-600">{opt.desc}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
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
