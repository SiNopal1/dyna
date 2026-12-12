import type { GoldHeistChestType, GoldHeistState } from "./types";

export const GOLD_HEIST_CHEST_LABELS: Record<
  GoldHeistChestType,
  { title: string; subtitle: string; tone: "emerald" | "amber" | "red" | "violet" }
> = {
  GOLD_SMALL: {
    title: "+150 Gold",
    subtitle: "Hidden coin pouch",
    tone: "emerald",
  },
  GOLD_LARGE: {
    title: "+350 Gold",
    subtitle: "Jackpot treasure!",
    tone: "emerald",
  },
  DOUBLE_GOLD: {
    title: "2× Gold",
    subtitle: "Doubled your stash",
    tone: "amber",
  },
  STEAL_25: {
    title: "Steal 25%",
    subtitle: "Siphoned opponent gold",
    tone: "violet",
  },
  SWAP_GOLD: {
    title: "Swap Gold!",
    subtitle: "Traded stashes with rival",
    tone: "violet",
  },
  ZONK: {
    title: "Empty Chest",
    subtitle: "Nothing inside (+0)",
    tone: "red",
  },
};

export function initGoldHeistState(): GoldHeistState {
  return {
    eligibleParticipantIds: [],
    pickedBy: {},
    lastRoundEvents: [],
  };
}

export function applyGoldHeistChestEffect(
  chestType: GoldHeistChestType,
  pickerScore: number,
  opponentScore: number,
): { newPickerScore: number; newOpponentScore: number; delta: number; targetDelta: number } {
  const safePicker = Math.max(0, pickerScore);
  const safeOpponent = Math.max(0, opponentScore);

  switch (chestType) {
    case "GOLD_SMALL":
      return {
        newPickerScore: safePicker + 150,
        newOpponentScore: safeOpponent,
        delta: 150,
        targetDelta: 0,
      };
    case "GOLD_LARGE":
      return {
        newPickerScore: safePicker + 350,
        newOpponentScore: safeOpponent,
        delta: 350,
        targetDelta: 0,
      };
    case "DOUBLE_GOLD": {
      const gained = safePicker > 0 ? safePicker : 200;
      return {
        newPickerScore: safePicker + gained,
        newOpponentScore: safeOpponent,
        delta: gained,
        targetDelta: 0,
      };
    }
    case "STEAL_25": {
      const stolen = Math.floor(safeOpponent * 0.25);
      return {
        newPickerScore: safePicker + stolen,
        newOpponentScore: safeOpponent - stolen,
        delta: stolen,
        targetDelta: -stolen,
      };
    }
    case "SWAP_GOLD":
      return {
        newPickerScore: safeOpponent,
        newOpponentScore: safePicker,
        delta: safeOpponent - safePicker,
        targetDelta: safePicker - safeOpponent,
      };
    case "ZONK":
      return {
        newPickerScore: safePicker,
        newOpponentScore: safeOpponent,
        delta: 0,
        targetDelta: 0,
      };
  }
}
