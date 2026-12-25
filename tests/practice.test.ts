import { describe, expect, it } from "vitest";
import { CARDS, getCard } from "../lib/catalog";
import { canLogPractice, practiceCount, togglePractice, toggleRevisit, viewDoesNotLog } from "../lib/practice";
import { emptyState } from "../lib/storage";

describe("practice semantics", () => {
  it("never logs curiosity cards as practice", () => {
    const curiosity = CARDS.filter((card) => card.category === "pure_curiosity");
    expect(curiosity).toHaveLength(5);
    let state = emptyState();
    for (const card of curiosity) {
      expect(card.has_practice).toBe(false);
      expect(canLogPractice(card)).toBe(false);
      state = togglePractice(state, card);
      state = toggleRevisit(state, card);
    }
    expect(practiceCount(state.practice)).toBe(0);
    expect(Object.keys(state.revisit)).toHaveLength(5);
  });

  it("view/expand/copy never logs, explicit toggle logs once and undo returns to 0", () => {
    const card = getCard("v4-opp-beyond-major-keywords")!;
    let state = emptyState();
    state = viewDoesNotLog(state);
    expect(practiceCount(state.practice)).toBe(0);
    state = togglePractice(state, card, "2026-12-25T00:00:00.000Z");
    expect(practiceCount(state.practice)).toBe(1);
    state = togglePractice(state, card);
    expect(practiceCount(state.practice)).toBe(0);
    state = togglePractice(state, card);
    state = togglePractice(state, card);
    expect(practiceCount(state.practice)).toBe(0);
  });
});
