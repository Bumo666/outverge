import { notesFromUnknown, notesPlainText } from "./notes";
import type { PracticeLog, RevisitLog, UserState } from "./types";

export type ImportSummary = {
  ok: boolean;
  error?: "invalid-json" | "invalid-shape";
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

function collectIds(value: unknown): string[] {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === "string") return item;
        if (isRecord(item) && typeof item.cardId === "string") return item.cardId;
        if (isRecord(item) && typeof item.id === "string") return item.id;
        return "";
      })
      .filter(Boolean);
  }
  if (isRecord(value)) return Object.keys(value);
  return [];
}

function extractNotes(payload: Record<string, unknown>): unknown {
  if ("privateNotes" in payload) return payload.privateNotes;
  if ("notes" in payload) return payload.notes;
  if (isRecord(payload.state) && "notes" in payload.state) return payload.state.notes;
  return null;
}

export function parseBackupJson(raw: string): { ok: true; payload: Record<string, unknown> } | { ok: false; error: ImportSummary["error"] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "invalid-json" };
  }
  if (typeof parsed === "string") return { ok: true, payload: { notes: parsed } };
  if (!isRecord(parsed)) return { ok: false, error: "invalid-shape" };
  return { ok: true, payload: parsed };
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

  const payload = parsed.payload;
  const incomingNotes = notesFromUnknown(extractNotes(payload), at);
  const existingText = new Set(state.notes.map((note) => note.text));
  const mergedNotes = [...state.notes];
  let notesImported = 0;
  let notesMerged = 0;
  for (const note of incomingNotes) {
    if (existingText.has(note.text)) {
      notesMerged += 1;
      continue;
    }
    mergedNotes.push(note);
    existingText.add(note.text);
    notesImported += 1;
  }

  const practice: PracticeLog = { ...state.practice };
  const practiceSkipped: string[] = [];
  const archivedLegacy = [...state.archivedLegacy];
  const practiceIds = [
    ...collectIds(payload.tried),
    ...collectIds(payload.practice),
    ...collectIds(payload.completions),
    ...collectIds(isRecord(payload.state) ? payload.state.practice : null),
  ];
  let practiceImported = 0;
  for (const id of practiceIds) {
    if (isCurrentCardId(id) && knownIds.has(id)) {
      if (!practice[id]) {
        practice[id] = { at };
        practiceImported += 1;
      }
    } else {
      practiceSkipped.push(id);
      archivedLegacy.push(`practice:${id}`);
    }
  }

  const revisit: RevisitLog = { ...state.revisit };
  const revisitSkipped: string[] = [];
  const revisitIds = [...collectIds(payload.revisit), ...collectIds(isRecord(payload.state) ? payload.state.revisit : null)];
  let revisitImported = 0;
  for (const id of revisitIds) {
    if (isCurrentCardId(id) && knownIds.has(id)) {
      if (!revisit[id]) {
        revisit[id] = { at };
        revisitImported += 1;
      }
    } else {
      revisitSkipped.push(id);
      archivedLegacy.push(`revisit:${id}`);
    }
  }

  if (practiceSkipped.length || revisitSkipped.length) {
    const archiveNote = `Archived legacy IDs (not applied to rewritten cards): ${[...practiceSkipped, ...revisitSkipped].join(", ")}`;
    if (!existingText.has(archiveNote)) {
      mergedNotes.push({ id: `note-archive-${at}`, text: archiveNote, updatedAt: at, cardId: null });
    }
  }

  return {
    state: {
      ...state,
      notes: mergedNotes,
      practice,
      revisit,
      archivedLegacy: [...new Set(archivedLegacy)],
    },
    summary: {
      ok: true,
      notesImported,
      notesMerged,
      practiceImported,
      practiceSkipped: [...new Set(practiceSkipped)],
      revisitImported,
      revisitSkipped: [...new Set(revisitSkipped)],
      archivedLegacy: [...new Set(archivedLegacy)],
    },
  };
}

export function backupHasNotes(state: UserState): boolean {
  return notesPlainText(state.notes).length > 0;
}
