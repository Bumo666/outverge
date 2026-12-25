import { beforeEach, describe, expect, it } from "vitest";
import { mergeBackup, parseBackupJson } from "../lib/importBackup";
import { addNote, clearNotes, deleteNote, editNote, notesPlainText } from "../lib/notes";
import { buildJsonExport, buildMarkdownExport } from "../lib/export";
import { CARDS } from "../lib/catalog";
import { emptyState, loadState, migrateLegacy, probeLocalStorage, resetMemoryStorage, saveState } from "../lib/storage";
import { STORAGE_PREFIX } from "../lib/types";

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
    removeItem(key: string) {
      map.delete(key);
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    get length() {
      return map.size;
    },
    map,
  };
}

describe("same-origin migration and JSON import", () => {
  beforeEach(() => resetMemoryStorage());

  it("migrates same-origin v3 notes once and never inherits rewritten card completions", () => {
    const storage = fakeStorage({
      "outverge.notes": "试读-17 旧笔记",
      "outverge.practice": JSON.stringify({
        "opp-rehab-product": true,
        "legacy-outreachy": true,
        "v4-opp-rehab-product": true,
      }),
    });
    const migrated = migrateLegacy(storage, emptyState());
    expect(notesPlainText(migrated.notes)).toContain("试读-17");
    expect(migrated.practice["opp-rehab-product"]).toBeUndefined();
    expect(migrated.practice["v4-opp-rehab-product"]).toBeUndefined();
    expect(migrated.archivedLegacy).toContain("practice:v4-opp-rehab-product");

    const again = migrateLegacy(storage, { ...migrated, notes: [{ id: "keep", text: "已有 v4 笔记", updatedAt: "2026-12-25T00:00:00.000Z" }] });
    expect(notesPlainText(again.notes)).toBe("已有 v4 笔记");
  });

  it("migrates all four realistic outverge.notes shapes and archives legacy practice", () => {
    const shapes: Array<{ name: string; raw: string; expected: string[] }> = [
      {
        name: "array of text objects",
        raw: JSON.stringify([{ id: "n1", cardId: "opp-outreachy", text: "array text note", updatedAt: "2026-01-01T00:00:00.000Z" }]),
        expected: ["array text note"],
      },
      {
        name: "array of content/body objects",
        raw: JSON.stringify([
          { cardId: "opp-a", content: "content note" },
          { cardId: "opp-b", body: "body note" },
        ]),
        expected: ["content note", "body note"],
      },
      {
        name: "record of strings",
        raw: JSON.stringify({ "opp-outreachy": "my old note" }),
        expected: ["my old note"],
      },
      {
        name: "record of note objects",
        raw: JSON.stringify({ "opp-outreachy": { text: "mapped object note", updatedAt: "2026-02-02T00:00:00.000Z" } }),
        expected: ["mapped object note"],
      },
    ];

    for (const shape of shapes) {
      resetMemoryStorage();
      const storage = fakeStorage({
        "outverge.notes": shape.raw,
        "outverge.practice": JSON.stringify({ "opp-rehab-product": true, "legacy-outreachy": true }),
      });
      const loaded = loadState(storage);
      expect(loaded.state.notes.map((note) => note.text), shape.name).toEqual(shape.expected);
      expect(loaded.state.practice["opp-rehab-product"]).toBeUndefined();
      expect(loaded.state.archivedLegacy).toEqual(expect.arrayContaining(["practice:opp-rehab-product", "practice:legacy-outreachy"]));
      saveState(storage, loaded.state);
      expect(JSON.parse(storage.getItem("outverge.v4.notes") || "[]").map((note: { text: string }) => note.text)).toEqual(shape.expected);

      const again = loadState(storage);
      expect(again.state.notes.map((note) => note.text)).toEqual(shape.expected);
    }
  });

  it("recovers notes after a previous v4.1 visit that set migrated without copying array notes", () => {
    const storage = fakeStorage({
      "outverge.notes": JSON.stringify([{ text: "still here" }]),
      "outverge.v4.notes": "[]",
      "outverge.v4.migrated": "1",
    });
    const loaded = loadState(storage);
    expect(notesPlainText(loaded.state.notes)).toBe("still here");
  });

  it("imports v3 and v4 JSON backups and rejects invalid JSON", () => {
    expect(parseBackupJson("{broken").ok).toBe(false);
    const known = new Set(CARDS.map((card) => card.card_id));
    const v3 = mergeBackup(
      emptyState(),
      JSON.stringify({ notes: "v3 note", practice: { "opp-rehab-product": true, "v4-opp-dorm-prototype": true } }),
      known,
      "2026-12-25T00:00:00.000Z",
    );
    expect(v3.summary.ok).toBe(true);
    expect(notesPlainText(v3.state.notes)).toContain("v3 note");
    expect(v3.state.practice["v4-opp-dorm-prototype"]).toBeTruthy();
    expect(v3.state.practice["opp-rehab-product"]).toBeUndefined();
    expect(v3.summary.practiceSkipped).toContain("opp-rehab-product");

    const v4 = mergeBackup(
      v3.state,
      JSON.stringify({
        privateNotes: [{ id: "n1", text: "v4 note", updatedAt: "2026-12-25T01:00:00.000Z" }],
        revisit: [{ cardId: "v4-cur-penguin-huddle" }],
      }),
      known,
      "2026-12-25T02:00:00.000Z",
    );
    expect(notesPlainText(v4.state.notes)).toContain("v4 note");
    expect(v4.state.revisit["v4-cur-penguin-huddle"]).toBeTruthy();
    expect(notesPlainText(v4.state.notes)).toContain("v3 note");
  });
});

describe("storage failure matrix", () => {
  beforeEach(() => resetMemoryStorage());

  it("falls back when the localStorage getter throws SecurityError", () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      get() {
        const error = new Error("blocked getter");
        error.name = "SecurityError";
        throw error;
      },
    });
    try {
      const probed = probeLocalStorage();
      expect(probed.status.mode).toBe("memory");
      expect(probed.status.reason).toBe("security");
      expect(probed.status.degraded).toBe(true);
    } finally {
      if (descriptor) Object.defineProperty(globalThis, "localStorage", descriptor);
      else delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });

  it("keeps using memory after QuotaExceededError and can still export", () => {
    const storage = fakeStorage();
    storage.setItem = () => {
      const error = new Error("full");
      error.name = "QuotaExceededError";
      throw error;
    };
    const probed = probeLocalStorage(storage);
    expect(probed.status.degraded).toBe(true);
    expect(probed.status.reason).toBe("quota");
    const state = addNote(emptyState(), "quota note");
    const saved = saveState(probed.storage, state);
    expect(saved.degraded).toBe(true);
    const loaded = loadState(probed.storage);
    expect(notesPlainText(loaded.state.notes)).toContain("quota note");
    const md = buildMarkdownExport(loaded.state, CARDS, "zh", { includeNotes: true, includeTried: false, includeRevisit: false });
    expect(md).toContain("quota note");
  });

  it("quarantines corrupt JSON without crashing", () => {
    const storage = fakeStorage({ [`${STORAGE_PREFIX}notes`]: "{broken" });
    const loaded = loadState(storage);
    expect(loaded.status.reason).toBe("corrupt");
    expect(loaded.state.notes).toEqual([]);
  });

  it("keeps readable data in memory when writes fail", () => {
    const storage = fakeStorage({
      [`${STORAGE_PREFIX}notes`]: JSON.stringify([{ id: "n1", text: "kept", updatedAt: "2026-12-25T00:00:00.000Z" }]),
    });
    storage.setItem = () => {
      const error = new Error("blocked write");
      error.name = "SecurityError";
      throw error;
    };
    const probed = probeLocalStorage(storage);
    expect(probed.status.degraded).toBe(true);
    const loaded = loadState(probed.storage);
    expect(notesPlainText(loaded.state.notes)).toContain("kept");
    const next = addNote(loaded.state, "session edit");
    saveState(probed.storage, next);
    const again = loadState(probed.storage);
    expect(notesPlainText(again.state.notes)).toContain("session edit");
    const json = buildJsonExport(again.state, CARDS, "en", { includeNotes: true, includeTried: false, includeRevisit: false });
    expect(json).toContain("session edit");
  });
});

describe("private notes lifecycle", () => {
  it("adds, edits, deletes, clears, and preserves text across a simulated language switch", () => {
    let state = emptyState();
    state = addNote(state, "原文笔记", "v41-humanities-museum-label", "2026-12-25T00:00:00.000Z");
    const id = state.notes[0].id;
    state = editNote(state, id, "改过的笔记", "2026-12-25T01:00:00.000Z");
    expect(state.notes[0].text).toBe("改过的笔记");
    expect(state.notes[0].updatedAt).toBe("2026-12-25T01:00:00.000Z");
    const switched = { ...state };
    expect(switched.notes[0].text).toBe("改过的笔记");
    state = deleteNote(state, id);
    expect(state.notes).toHaveLength(0);
    state = addNote(state, "again");
    state = clearNotes(state);
    expect(state.notes).toHaveLength(0);
  });

  it("exports notes only when the toggle is on, and reload restores CRUD", () => {
    const storage = fakeStorage();
    let state = addNote(emptyState(), "persist me", null, "2026-12-25T00:00:00.000Z");
    saveState(storage, state);
    const loaded = loadState(storage);
    expect(notesPlainText(loaded.state.notes)).toBe("persist me");
    const withNotes = buildMarkdownExport(loaded.state, CARDS, "en", { includeNotes: true, includeTried: false, includeRevisit: false });
    const without = buildMarkdownExport(loaded.state, CARDS, "en", { includeNotes: false, includeTried: false, includeRevisit: false });
    expect(withNotes).toContain("persist me");
    expect(without).not.toContain("persist me");
    state = deleteNote(loaded.state, loaded.state.notes[0].id);
    saveState(storage, state);
    expect(loadState(storage).state.notes).toHaveLength(0);
  });
});
