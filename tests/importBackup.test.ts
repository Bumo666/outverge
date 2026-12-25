import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { CARD_IDS, CARDS } from "../lib/catalog";
import { mergeBackup } from "../lib/importBackup";
import { emptyState } from "../lib/storage";
import { buildJsonExport } from "../lib/export";

it("migrates the downloaded v3 export and retains archived timestamps through JSON export", () => {
  const raw = readFileSync("tests/fixtures/horizon-615b-v3-export.jsonl", "utf8");
  const [note, tried] = raw.trim().split("\n").map((row) => JSON.parse(row));
  const { state, summary } = mergeBackup(emptyState(), raw, CARD_IDS);
  expect(summary).toMatchObject({ ok: true, notesImported: 1, invalidLines: [], practiceSkipped: ["cur-fish-light"] });
  expect(state.notes[0]).toMatchObject({ cardId: note.cardId, text: note.text, updatedAt: note.updatedAt });
  expect(state.practice).toEqual({});
  expect(state.archivedLegacy).toEqual(["practice:cur-fish-light"]);
  expect(state.archivedTimes["practice:cur-fish-light"].at).toBe(tried.triedAt);
  expect(mergeBackup(state, raw, CARD_IDS).state).toEqual(state);
  const json = buildJsonExport(state, CARDS, "en", { includeTried: true, includeNotes: true, includeRevisit: true });
  expect(mergeBackup(emptyState(), json, CARD_IDS).state).toEqual(state);
});

it("accepts a single JSONL record and preserves identical text on different cards", () => {
  const note = { type: "note", text: "  test  ", cardId: "old" };
  const first = mergeBackup(emptyState(), JSON.stringify(note), CARD_IDS);
  const second = mergeBackup(first.state, JSON.stringify({ ...note, cardId: "other" }), CARD_IDS);
  expect(second.state.notes.map((n) => n.text)).toEqual(["  test  ", "  test  "]);
});

it("reports physical line numbers and keeps valid practice and bookmarks", () => {
  const cardId = CARDS[0].card_id;
  const raw = "\uFEFF" + [
    JSON.stringify({ type: "practice", cardId, at: "a" }), "", "{", '{"type":"note","text":" "}',
    JSON.stringify({ type: "bookmark", cardId, bookmarkedAt: "b" }), "null", '{"type":"tried"}',
    '{"type":"unknown"}', '{"type":"revisit","cardId":"old"}',
  ].join("\r\n");
  const { state, summary } = mergeBackup(emptyState(), raw, CARD_IDS);
  expect(summary.invalidLines).toEqual([3, 4, 6, 7, 8]);
  expect(state.practice[cardId].at).toBe("a");
  expect(state.revisit[cardId].at).toBe("b");
  expect(state.archivedLegacy).toEqual(["revisit:old"]);
});

it("leaves the original state untouched when all rows fail", () => {
  const original = emptyState();
  const { state, summary } = mergeBackup(original, "bad\n{}", CARD_IDS);
  expect(summary.ok).toBe(false);
  expect(state).toBe(original);
});
