import { describe, expect, it } from "vitest";
import { CARDS, CONTENT, allVerifiedUrls } from "../lib/catalog";
import { LETTER_EN, LETTER_ZH } from "../lib/letter";

describe("locked content pack", () => {
  it("ships 20 cards and the museum-label default first card", () => {
    expect(CARDS).toHaveLength(20);
    expect(CARDS[0]?.card_id).toBe("v41-humanities-museum-label");
    expect(CONTENT.pool_design.default_first_card_id).toBe("v41-humanities-museum-label");
  });

  it("keeps every verified URL from the locked pack", () => {
    const urls = allVerifiedUrls();
    expect(urls).toContain("https://www.xjtlu.edu.cn/zh/news/2025/07/youxijiancewulianwangkangfu");
    expect(urls).toContain("https://www.nasa.gov/aeronautics/aeronautics-stem/bga/booster-staging-interactive/");
    expect(urls.length).toBeGreaterThanOrEqual(32);
    expect(CONTENT.paths).toHaveLength(2);
    expect(CONTENT.explore_v41.events).toHaveLength(5);
    expect(CONTENT.non_stem_route.branches).toHaveLength(3);
  });

  it("preserves founder letter signature lines verbatim", () => {
    expect(LETTER_ZH).toContain("Adrian Wang 写于圣诞节");
    expect(LETTER_ZH).toContain("愿每一个人的认知边界，都不必止于自己的出身、专业与成长环境。");
    expect(LETTER_EN).toContain("Adrian Wang, written on Christmas");
    expect(LETTER_EN).toContain("May no one's cognitive horizon ever be bounded by their background, their major, or the environment they grew up in.");
  });
});
