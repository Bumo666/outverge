import { notesFromUnknown, notesPlainText } from "./notes";
import type { PracticeLog, UserState } from "./types";

export type ImportSummary = {
  ok: boolean;
  error?: "invalid-json" | "invalid-shape";
  invalidLines: number[];
  notesImported: number;
  notesMerged: number;
  practiceImported: number;
  practiceSkipped: string[];
  revisitImported: number;
  revisitSkipped: string[];
  archivedLegacy: string[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isCurrentCardId(id: string): boolean {
  return id.startsWith("v4-") || id.startsWith("v41-");
}

function entries(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.flatMap((item): Record<string, unknown>[] => {
      if (typeof item === "string") return [{ cardId: item }];
      return isRecord(item) ? [{ ...item, cardId: item.cardId ?? item.id }] : [];
    });
  }
  if (!isRecord(value)) return [];
  return Object.entries(value).map(([cardId, meta]) => ({
    ...(isRecord(meta) ? meta : { at: meta }), cardId,
  }));
}

function extractNotes(payload: Record<string, unknown>): unknown {
  if ("privateNotes" in payload) return payload.privateNotes;
  if ("notes" in payload) return payload.notes;
  return null;
}

type ParsedBackup = (
  | { ok: true; payload: Record<string, unknown> }
  | { ok: false; error: ImportSummary["error"] }
) & { invalidLines: number[] };

export function parseBackupJson(raw: string): ParsedBackup {
  const input = raw.replace(/^\uFEFF/, "");
  const invalidLines: number[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch {
    // A JSONL file or damaged JSON. Only accept complete typed records below.
  }
  if (typeof parsed === "string" && parsed.trim()) return { ok: true, payload: { notes: parsed }, invalidLines };
  if (isRecord(parsed)) {
    const keys = ["privateNotes", "notes", "tried", "practice", "completions", "revisit", "bookmarks"];
    const nested = isRecord(parsed.state) ? parsed.state : {};
    if (keys.some((key) => key in parsed || key in nested) || parsed.product === "Outverge") return { ok: true, payload: parsed, invalidLines };
  }

  const notes: unknown[] = [];
  const tried: unknown[] = [];
  const revisit: unknown[] = [];
  input.split(/\r?\n/).forEach((line, index) => {
    if (!line.trim()) return;
    let item: unknown;
    try {
      item = JSON.parse(line);
    } catch {
      invalidLines.push(index + 1);
      return;
    }
    if (isRecord(item)) {
      const hasCard = typeof item.cardId === "string" && item.cardId.trim();
      if (item.type === "note" && (hasCard || item.cardId == null) && typeof item.text === "string" && item.text.trim()) {
        notes.push(item);
        return;
      }
      if (hasCard && (item.type === "practice" || item.type === "tried")) {
        tried.push(item);
        return;
      }
      if (hasCard && (item.type === "bookmark" || item.type === "revisit")) {
        revisit.push(item);
        return;
      }
    }
    invalidLines.push(index + 1);
  });
  if (!notes.length && !tried.length && !revisit.length) {
    return { ok: false, error: parsed === undefined ? "invalid-json" : "invalid-shape", invalidLines };
  }
  return { ok: true, payload: { notes, tried, revisit }, invalidLines };
}

export function mergeBackup(state: UserState, raw: string, knownIds: Set<string>, at = new Date().toISOString()): {
  state: UserState;
  summary: ImportSummary;
} {
  const parsed = parseBackupJson(raw);
  if (!parsed.ok) {
    return {
      state,
      summary: {
        ok: false,
        error: parsed.error,
        invalidLines: parsed.invalidLines,
        notesImported: 0,
        notesMerged: 0,
        practiceImported: 0,
        practiceSkipped: [],
        revisitImported: 0,
        revisitSkipped: [],
        archivedLegacy: [],
      },
    };
  }

  const payload = { ...(isRecord(parsed.payload.state) ? parsed.payload.state : {}), ...parsed.payload };
  const incomingNotes = notesFromUnknown(extractNotes(payload), at);
  const noteKey = (note: UserState["notes"][number]) => JSON.stringify([note.cardId ?? null, note.text]);
  const existing = new Set(state.notes.map(noteKey));
  const mergedNotes = [...state.notes];
  let notesImported = 0;
  let notesMerged = 0;
  for (const note of incomingNotes) {
    if (existing.has(noteKey(note))) {
      notesMerged += 1;
      continue;
    }
    mergedNotes.push(note);
    existing.add(noteKey(note));
    notesImported += 1;
  }

  const archivedLegacy = new Set(state.archivedLegacy);
  const archivedTimes = { ...state.archivedTimes };
  function mergeLog(kind: "practice" | "revisit", values: unknown[]) {
    const log: PracticeLog = { ...state[kind] };
    const skipped = new Set<string>();
    let imported = 0;
    for (const item of values.flatMap(entries)) {
      const id = item.cardId;
      if (typeof id !== "string" || !id.trim()) continue;
      const time = item.at ?? item.triedAt ?? item.bookmarkedAt ?? item.updatedAt;
      const timestamp = typeof time === "string" && time ? time : null;
      if (item.archived || !isCurrentCardId(id) || !knownIds.has(id)) {
        const key = `${kind}:${id}`;
        skipped.add(id);
        archivedLegacy.add(key);
        if (timestamp) archivedTimes[key] ??= { at: timestamp };
      } else if (!log[id]) {
        log[id] = { at: timestamp ?? at };
        imported++;
      }
    }
    return { log, imported, skipped: [...skipped] };
  }
  const { log: practice, imported: practiceImported, skipped: practiceSkipped } =
    mergeLog("practice", [payload.tried, payload.practice, payload.completions]);
  const { log: revisit, imported: revisitImported, skipped: revisitSkipped } =
    mergeLog("revisit", [payload.revisit, payload.bookmarks]);

  if (practiceSkipped.length || revisitSkipped.length) {
    const archiveNote = `Archived legacy IDs (not applied to rewritten cards): ${[...practiceSkipped, ...revisitSkipped].join(", ")}`;
    if (!mergedNotes.some((note) => note.text === archiveNote)) {
      mergedNotes.push({ id: `note-archive-${at}`, text: archiveNote, updatedAt: at, cardId: null });
    }
  }

  return {
    state: {
      ...state,
      notes: mergedNotes,
      practice,
      revisit,
      archivedTimes,
      archivedLegacy: [...archivedLegacy],
    },
    summary: {
      ok: true,
      invalidLines: parsed.invalidLines,
      notesImported,
      notesMerged,
      practiceImported,
      practiceSkipped,
      revisitImported,
      revisitSkipped,
      archivedLegacy: [...archivedLegacy],
    },
  };
}

export function backupHasNotes(state: UserState): boolean {
  return notesPlainText(state.notes).length > 0;
}
