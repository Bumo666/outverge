import type { Card, PracticeLog, RevisitLog, UserState } from "./types";

export function canLogPractice(card: Card): boolean {
  return card.has_practice === true && card.category !== "pure_curiosity";
}

export function practiceCount(practice: PracticeLog): number {
  return Object.keys(practice).length;
}

export function logPractice(state: UserState, card: Card, at = new Date().toISOString()): UserState {
  if (!canLogPractice(card)) return state;
  if (state.practice[card.card_id]) return state;
  return {
    ...state,
    practice: { ...state.practice, [card.card_id]: { at } },
  };
}

export function undoPractice(state: UserState, cardId: string): UserState {
  if (!state.practice[cardId]) return state;
  const next = { ...state.practice };
  delete next[cardId];
  return { ...state, practice: next };
}

export function togglePractice(state: UserState, card: Card, at = new Date().toISOString()): UserState {
  if (!canLogPractice(card)) return state;
  if (state.practice[card.card_id]) return undoPractice(state, card.card_id);
  return logPractice(state, card, at);
}

export function toggleRevisit(state: UserState, card: Card, at = new Date().toISOString()): UserState {
  if (card.has_practice || card.category !== "pure_curiosity") return state;
  const next: RevisitLog = { ...state.revisit };
  if (next[card.card_id]) delete next[card.card_id];
  else next[card.card_id] = { at };
  return { ...state, revisit: next };
}

export function viewDoesNotLog(state: UserState): UserState {
  return state;
}
