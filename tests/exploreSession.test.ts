import { expect, it } from "vitest";
import { createExploreSession } from "../lib/exploreSession";
import { CONTENT } from "../lib/catalog";
import { DEFAULT_FIRST_CARD_ID } from "../lib/types";

it("excludes Today and keeps overlapping event and surprise results unique after reload", () => {
  let value = "bad JSON";
  const store = () => ({ removeItem: () => { value = ""; }, getItem: () => value, setItem: (_: string, data: string) => { value = data; } });
  const session = createExploreSession(store);
  session.remember([DEFAULT_FIRST_CARD_ID]);
  const { events, surprise_entry } = CONTENT.explore_v41;
  const results = events.flatMap((event) => session.take(event.related_card_ids));
  expect(results.length).toBeGreaterThan(0);
  expect(results).not.toContain(DEFAULT_FIRST_CARD_ID);
  const reloaded = createExploreSession(store);
  expect(reloaded.take(events[0].related_card_ids)).toEqual([]);
  const all = [DEFAULT_FIRST_CARD_ID, ...results, ...reloaded.take(surprise_entry.cycle_card_ids)];
  expect(new Set(all).size).toBe(all.length);
  reloaded.clear();
  expect(reloaded.take(["a"])).toEqual(["a"]);
});

it("retains seen IDs when the storage getter throws", () => {
  const session = createExploreSession(() => { throw new DOMException("blocked", "SecurityError"); });
  session.remember(["a"]);
  expect(session.take(["a", "b", "b", "c"], 1)).toEqual(["b"]);
  expect(session.take(["b", "c", "c"])).toEqual(["c"]);
  expect(session.take(["a", "b", "c"])).toEqual([]);
});
