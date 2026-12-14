"use client";

import type { PotionTier } from "@/lib/game-engine/modes";

interface AlchemistCauldronVisualProps {
  tier: PotionTier | null;
  catalystActive: boolean;
  compact?: boolean;
}

const LIQUID_THEME: Record<
  PotionTier | "IDLE",
  {
    fill: string;
    surface: string;
    glow: string;
    bubble: string;
    label: string;
  }
> = {
  IDLE: {
    fill: "#10b981",
    surface: "#34d399",
    glow: "rgba(16, 185, 129, 0.25)",
    bubble: "#a7f3d0",
    label: "Ready to Brew",
  },
  MYTHIC: {
    fill: "#f59e0b",
    surface: "#fde047",
    glow: "rgba(245, 158, 11, 0.45)",
    bubble: "#fef08a",
    label: "Mythic Elixir!",
  },
  EPIC: {
    fill: "#a855f7",
    surface: "#d8b4fe",
    glow: "rgba(168, 85, 247, 0.38)",
    bubble: "#f3e8ff",
    label: "Epic Draught",
  },
  RARE: {
    fill: "#0284c7",
    surface: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.35)",
    bubble: "#bae6fd",
    label: "Rare Tonic",
  },
  COMMON: {
    fill: "#16a34a",
    surface: "#4ade80",
    glow: "rgba(74, 222, 128, 0.28)",
    bubble: "#bbf7d0",
    label: "Common Vial",
  },
  FIZZLED: {
    fill: "#64748b",
    surface: "#94a3b8",
    glow: "rgba(148, 163, 184, 0.2)",
    bubble: "#cbd5e1",
    label: "Fizzled Smoke",
  },
};

export function AlchemistCauldronVisual({
  tier,
  catalystActive,
  compact = false,
}: AlchemistCauldronVisualProps) {
  const theme = LIQUID_THEME[tier ?? "IDLE"];

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-lg border bg-[#0f171a] ${
        catalystActive
          ? "border-[#f59e0b] ring-1 ring-[#f59e0b]/60"
          : "border-line"
      } ${compact ? "h-36" : "h-44"}`}
      style={{
        boxShadow: `inset 0 0 32px ${
          catalystActive ? "rgba(245, 158, 11, 0.25)" : theme.glow
        }`,
      }}
    >
      <svg
        viewBox="0 0 220 140"
        className="h-full w-full max-w-[230px]"
        role="img"
        aria-label={`Alchemist cauldron: ${theme.label}${catalystActive ? " (Catalyst Active)" : ""}`}
      >
        <defs>
          <radialGradient id="alc-glow" cx="50%" cy="45%" r="50%">
            <stop offset="0%" stopColor={catalystActive ? "#fbbf24" : theme.surface} stopOpacity="0.35" />
            <stop offset="100%" stopColor={theme.fill} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="110" cy="64" r="56" fill="url(#alc-glow)" />

        {catalystActive && (
          <circle
            cx="110"
            cy="72"
            r="46"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.85"
          />
        )}

        {/* Smoke puffs if fizzled, sparkles if mythic, bubbles otherwise */}
        {tier === "FIZZLED" ? (
          <g fill="#94a3b8" opacity="0.6">
            <circle cx="88" cy="40" r="10" />
            <circle cx="105" cy="30" r="13" />
            <circle cx="126" cy="36" r="11" />
            <circle cx="114" cy="20" r="8" />
          </g>
        ) : (
          <g>
            <circle cx="92" cy="44" r="3.5" fill={theme.bubble} opacity="0.85" />
            <circle cx="112" cy="34" r="4.5" fill={theme.bubble} opacity="0.75" />
            <circle cx="128" cy="46" r="3" fill={theme.bubble} opacity="0.9" />
            {(tier === "MYTHIC" || catalystActive) && (
              <g fill="#fde047">
                <path d="M74 34 L76 39 L81 41 L76 43 L74 48 L72 43 L67 41 L72 39 Z" />
                <path d="M145 28 L146.8 32.2 L151 34 L146.8 35.8 L145 40 L143.2 35.8 L139 34 L143.2 32.2 Z" />
                <path d="M110 15 L112 20 L117 22 L112 24 L110 29 L108 24 L103 22 L108 20 Z" />
              </g>
            )}
          </g>
        )}

        {/* Cauldron liquid top */}
        <ellipse cx="110" cy="60" rx="37" ry="9" fill={theme.fill} />
        <ellipse cx="110" cy="59" rx="31" ry="5.5" fill={theme.surface} opacity="0.85" />

        {/* Cauldron body */}
        <path
          d="M70 60 C65 92, 78 116, 110 116 C142 116, 155 92, 150 60 Z"
          fill="#1f2933"
          stroke="#475569"
          strokeWidth="2"
        />
        {/* Rim */}
        <ellipse
          cx="110"
          cy="60"
          rx="42"
          ry="9"
          fill="none"
          stroke="#64748b"
          strokeWidth="4"
        />
        {/* Highlight */}
        <path
          d="M80 72 C78 88, 84 100, 94 106"
          fill="none"
          stroke="#475569"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Cauldron feet */}
        <path d="M84 112 L78 124 M136 112 L142 124" stroke="#334155" strokeWidth="5" strokeLinecap="round" />

        {/* Hearth embers */}
        <ellipse cx="110" cy="126" rx="28" ry="4" fill="#ea580c" opacity="0.55" />
        <ellipse cx="110" cy="126" rx="18" ry="2.5" fill="#fbbf24" opacity="0.8" />
      </svg>

      <div className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: theme.surface }}
          aria-hidden="true"
        />
        <span>{theme.label}</span>
      </div>

      {catalystActive && (
        <div className="pointer-events-none absolute right-2 top-2 rounded-md border border-[#f59e0b]/60 bg-[#451a03]/85 px-2 py-0.5 font-mono text-[10px] font-bold text-[#fde047]">
          2× CATALYST
        </div>
      )}
    </div>
  );
}
