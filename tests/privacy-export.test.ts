import { describe, expect, it } from "vitest";
import { CARDS, CONTENT, getCard } from "../lib/catalog";
import { containsPrivateNotes, publicCardCopy, publicPathCopy } from "../lib/copy";
import { buildJsonExport, buildMarkdownExport } from "../lib/export";
import { skippableStepIds } from "../lib/paths";
import { emptyState } from "../lib/storage";

describe("privacy isolation and exports", () => {
  it("public card and path copy never include private notes", () => {
    const notes = "试读-17";
    const card = getCard("v4-opp-beyond-major-keywords")!;
    const cardCopy = publicCardCopy(card, "zh", "china");
    expect(containsPrivateNotes(cardCopy, notes)).toBe(false);
    expect(cardCopy.includes(notes)).toBe(false);
    const path = CONTENT.paths[0];
    const pathCopy = publicPathCopy(path, "zh", "two-nights", new Set());
    expect(pathCopy.includes(notes)).toBe(false);
  });

  it("two-nights-a-week path copy matches active non-skipped steps only", () => {
    const path = CONTENT.paths[0];
    const skip = new Set(skippableStepIds(path));
    const full = publicPathCopy(path, "en", "two-nights", new Set());
    const weekly = publicPathCopy(path, "en", "two-evenings-week", skip);
    const skippedStep = path.nights[1].steps.en[path.nights[1].steps.en.length - 1];
    expect(full.includes(skippedStep)).toBe(true);
    expect(weekly.includes(skippedStep)).toBe(false);
    expect(weekly.includes(path.nights[0].steps.en[0])).toBe(true);
    expect(weekly.includes("Week 1")).toBe(true);
    expect(weekly.includes("Week 2")).toBe(true);
  });

  it("export generator produces markdown and json respecting toggles", () => {
    const state = {
      ...emptyState(),
      notes: [{ id: "n1", text: "试读-17", updatedAt: "2026-12-25T00:00:00.000Z" }],
      practice: { "v4-opp-beyond-major-keywords": { at: "2026-12-25T00:00:00.000Z" } },
      revisit: { "v4-cur-penguin-huddle": { at: "2026-12-25T00:00:00.000Z" } },
    };
    const md = buildMarkdownExport(state, CARDS, "zh", { includeNotes: true, includeTried: true, includeRevisit: false }, "2026-12-25T00:00:00.000Z");
    expect(md).toContain("试读-17");
    expect(md).toContain("会观察一个人怎么走路");
    expect(md).not.toContain("企鹅群最边缘");
    const json = JSON.parse(
      buildJsonExport(state, CARDS, "en", { includeNotes: false, includeTried: true, includeRevisit: true }, "2026-12-25T00:00:00.000Z"),
    );
    expect(json.privateNotes).toBeUndefined();
    expect(json.tried).toHaveLength(1);
    expect(json.revisit).toHaveLength(1);
  });
});
