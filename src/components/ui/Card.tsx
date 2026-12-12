import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  interactive = false,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={`rounded border border-line-strong bg-surface p-5 sm:p-6 neon-card-ring transition-colors duration-150 ${
        interactive ? "hover:border-[#285d49] dark:hover:border-[#cae6dc]/45" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

type BadgeTone = "slate" | "blue" | "indigo" | "signal" | "emerald" | "amber" | "red";

const TONE_CLASSES: Record<BadgeTone, string> = {
  slate: "bg-subtle text-ink-secondary border-line-strong",
  blue: "bg-brand-soft text-[#cae6dc] border-[#285d49] light:text-[#1d4738] light:border-[#b7d6cb]",
  indigo: "bg-brand-soft text-[#cae6dc] border-[#285d49] light:text-[#1d4738] light:border-[#b7d6cb]",
  signal: "bg-[#285d49] text-white border-[#34755d]",
  emerald:
    "bg-[#102920] text-[#cae6dc] border-[#285d49] light:bg-[#e6f4ee] light:text-[#1d4738] light:border-[#b7d6cb]",
  amber:
    "bg-[#292110] text-[#f5d08a] border-[#5c4820] light:bg-[#fef6e4] light:text-[#854d0e] light:border-[#f3d69b]",
  red: "bg-[#2b1215] text-[#fca5a5] border-[#7f1d1d] light:bg-[#fef2f2] light:text-[#b91c1c] light:border-[#fecaca]",
};

export function Badge({
  children,
  tone = "slate",
  className = "",
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
