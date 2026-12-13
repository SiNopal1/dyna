"use client";

import { useEffect, useRef, useState } from "react";
import {
  getShipVisualCondition,
  SHIP_STATE_IMAGE_PATHS,
  type ModeOutcome,
} from "@/lib/game-engine/modes";

interface SaveTheShipVisualProps {
  hullIntegrity: number;
  waterLevel: number;
  outcome?: ModeOutcome;
  lastEventType?: string | null;
  compact?: boolean;
}

const DOT_TONE_CLASS: Record<"emerald" | "amber" | "red", string> = {
  emerald: "bg-[#22c55e] shadow-[0_0_8px_rgba(34,197,94,0.85)]",
  amber: "bg-[#f59e0b] shadow-[0_0_8px_rgba(245,158,11,0.85)]",
  red: "bg-[#ef4444] shadow-[0_0_8px_rgba(239,68,68,0.85)]",
};

export function SaveTheShipVisual({
  hullIntegrity,
  waterLevel,
  outcome = "PLAYING",
  lastEventType = null,
  compact = false,
}: SaveTheShipVisualProps) {
  const condition = getShipVisualCondition(hullIntegrity, waterLevel);
  const [isHit, setIsHit] = useState(false);
  const prevHullRef = useRef<number>(hullIntegrity);

  // Preload all 9 ship state frames once so tier transitions never flicker.
  useEffect(() => {
    for (const src of SHIP_STATE_IMAGE_PATHS) {
      const img = new window.Image();
      img.src = src;
    }
  }, []);

  // Trigger a brief jolt when a hull breach lowers hull integrity.
  useEffect(() => {
    const hullDropped = hullIntegrity < prevHullRef.current;
    prevHullRef.current = hullIntegrity;
    if (lastEventType === "LEAK" && hullDropped) {
      setIsHit(true);
      const timer = setTimeout(() => setIsHit(false), 480);
      return () => clearTimeout(timer);
    }
  }, [hullIntegrity, lastEventType]);

  const displayLabel =
    outcome === "WON"
      ? "Voyage Complete!"
      : outcome === "LOST"
        ? "Ship Sank"
        : condition.statusLabel;

  const displayTone: "emerald" | "amber" | "red" =
    outcome === "WON"
      ? "emerald"
      : outcome === "LOST"
        ? "red"
        : condition.tone;

  const motionClass =
    outcome === "LOST"
      ? ""
      : isHit
        ? "animate-ship-hit"
        : condition.tone === "red"
          ? "animate-ship-rock"
          : "animate-ship-bob";

  const altText = `Ship condition: ${displayLabel} (Hull ${Math.round(hullIntegrity)}%, Water ${Math.round(waterLevel)}%)`;

  return (
    <div
      className={`relative aspect-[730/394] w-full overflow-hidden rounded-lg border border-line bg-subtle ${
        compact ? "" : "shadow-sm"
      }`}
    >
      <img
        src={condition.imageSrc}
        alt={altText}
        width={722}
        height={388}
        className={`h-full w-full scale-[1.03] object-cover transition-opacity duration-300 ${motionClass}`}
      />

      <div
        className="pointer-events-none absolute left-2 top-2 inline-flex max-w-[calc(100%-1rem)] items-center gap-1.5 rounded-md border border-white/15 bg-black/70 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-xs"
        aria-live="polite"
      >
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${DOT_TONE_CLASS[displayTone]}`}
          aria-hidden="true"
        />
        <span className="truncate">{displayLabel}</span>
      </div>
    </div>
  );
}
