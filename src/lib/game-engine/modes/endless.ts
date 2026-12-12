import type { EndlessModeState } from "./types";

export function initEndlessState(): EndlessModeState {
  return {
    questionsAnswered: 0,
    cycle: 1,
    outcome: "PLAYING",
  };
}

export function applyEndlessAnswer(
  state: EndlessModeState,
  nextIndex: number,
  currentQueueLength: number,
): EndlessModeState {
  if (state.outcome !== "PLAYING") return state;

  const cycled = nextIndex >= currentQueueLength;
  return {
    ...state,
    questionsAnswered: state.questionsAnswered + 1,
    cycle: cycled ? state.cycle + 1 : state.cycle,
  };
}
