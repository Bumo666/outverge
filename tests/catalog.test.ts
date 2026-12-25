import { describe, expect, it } from "vitest";
import { CARDS, CONTENT, dailyCardId, getCard, rotationCards, sourcesForRegion } from "../lib/catalog";
import { normalizeRegion, resolveRegion } from "../lib/resolve";
import { DEFAULT_FIRST_CARD_ID } from "../lib/types";

describe("v4.1 pool, default card, and ranking", () => {
  it("keeps EEG SSP in the advanced pool and out of the starter rotation", () => {
    const starter = CONTENT.pool_design.pools.starter.card_ids;
    const advanced = CONTENT.pool_design.pools.advanced.card_ids;
    expect(starter).toHaveLength(19);
    expect(advanced).toEqual(["v4-cross-mne-ssp-blink"]);
    expect(starter).not.toContain("v4-cross-mne-ssp-blink");
    expect(getCard("v4-cross-mne-ssp-blink")?.pool).toBe("advanced");
    expect(rotationCards(false).some((card) => card.card_id === "v4-cross-mne-ssp-blink")).toBe(false);
    expect(rotationCards(true).some((card) => card.card_id === "v4-cross-mne-ssp-blink")).toBe(true);
  });

  it("locks the default first card for question-first and letter-first entries", () => {
    expect(DEFAULT_FIRST_CARD_ID).toBe("v41-humanities-museum-label");
    expect(dailyCardId("2026-12-25", true, null)).toBe("v41-humanities-museum-label");
    expect(dailyCardId("2026-12-26", true, null)).toBe("v41-humanities-museum-label");
    expect(dailyCardId("2026-12-25", true, "v4-cur-penguin-huddle")).toBe("v4-cur-penguin-huddle");
    const firstTen = CONTENT.pool_design.pools.starter.card_ids.slice(0, 10);
    expect(firstTen.some((id) => getCard(id)?.rehab_gait_prosthesis_or_coding)).toBe(false);
  });

  it("maps legacy regions and ranks English sources first for en + global", () => {
    expect(normalizeRegion("cn-campus")).toBe("china");
    expect(normalizeRegion("en-non-us")).toBe("uk");
    expect(resolveRegion({ urlRegion: "cn-campus" })).toBe("china");
    expect(resolveRegion({ savedRegion: "en-non-us" })).toBe("uk");
    const card = getCard("v4-opp-beyond-major-keywords")!;
    const ranked = sourcesForRegion(card, "global", "en");
    expect(ranked[0]?.source_language).toBe("en");
    expect(ranked.some((source) => source.source_language === "zh")).toBe(true);
    const zh = sourcesForRegion(card, "global", "zh");
    expect(zh[0]?.source_language === "zh" || zh[0]?.source_language?.startsWith("zh")).toBe(true);
    expect(sourcesForRegion(card, "china", "en")).toHaveLength(card.sources.length);
  });

  it("ships source roles on every card source", () => {
    expect(CARDS).toHaveLength(20);
    for (const card of CARDS) {
      for (const source of card.sources) {
        expect(["direct_case", "similar_case", "mechanism", "site_exercise"]).toContain(source.source_role);
      }
    }
  });
});
