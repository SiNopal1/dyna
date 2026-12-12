import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "signal";
type Size = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "rounded-full bg-brand text-brand-ink hover:bg-brand-hover border border-brand disabled:opacity-50",
  signal:
    "rounded-full bg-[#285d49] text-white hover:bg-[#317159] border border-[#285d49] disabled:opacity-50",
  secondary:
    "rounded bg-subtle text-ink hover:border-brand/50 border border-line-strong disabled:opacity-50",
  outline:
    "rounded bg-transparent text-ink hover:bg-subtle border border-line-strong disabled:opacity-50",
  ghost:
    "rounded bg-transparent text-ink-secondary hover:bg-subtle hover:text-ink border border-transparent disabled:opacity-50",
  danger:
    "rounded bg-[#b91c1c] text-white hover:bg-[#991b1b] border border-[#b91c1c] disabled:opacity-50",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "min-h-10 px-3.5 py-1.5 text-sm",
  md: "min-h-11 px-5 py-2 text-sm",
  lg: "min-h-12 px-6 py-2.5 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
