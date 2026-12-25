import type { PrivateNote, UserState } from "./types";

export function notesPlainText(notes: PrivateNote[]): string {
  return notes
    .map((note) => note.text.trim())
    .filter(Boolean)
    .join("\n\n");
}

export function addNote(state: UserState, text: string, cardId?: string | null, at = new Date().toISOString()): UserState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  const note: PrivateNote = {
    id: `note-${at}-${Math.random().toString(36).slice(2, 8)}`,
    text: trimmed,
    updatedAt: at,
    cardId: cardId ?? null,
  };
  return { ...state, notes: [...state.notes, note] };
}

export function editNote(state: UserState, id: string, text: string, at = new Date().toISOString()): UserState {
  const trimmed = text.trim();
  if (!trimmed) return state;
  return {
    ...state,
    notes: state.notes.map((note) => (note.id === id ? { ...note, text: trimmed, updatedAt: at } : note)),
  };
}

export function deleteNote(state: UserState, id: string): UserState {
  return { ...state, notes: state.notes.filter((note) => note.id !== id) };
}

export function clearNotes(state: UserState): UserState {
  return { ...state, notes: [] };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function verbatimText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.trim() ? value : null;
}

function textFromNoteLike(value: unknown): string | null {
  const direct = verbatimText(value);
  if (direct) return direct;
  if (!isRecord(value)) return null;
  return verbatimText(value.text) ?? verbatimText(value.content) ?? verbatimText(value.body);
}

function noteFromUnknownItem(
  item: unknown,
  index: number,
  at: string,
  fallbackCardId: string | null = null,
): PrivateNote | null {
  const text = textFromNoteLike(item);
  if (!text) return null;
  if (!isRecord(item)) {
    return { id: `note-import-${at}-${index}`, text, updatedAt: at, cardId: fallbackCardId };
  }
  const id = typeof item.id === "string" && item.id ? item.id : `note-import-${at}-${index}`;
  const updatedAt =
    typeof item.updatedAt === "string"
      ? item.updatedAt
      : typeof item.createdAt === "string"
        ? item.createdAt
        : at;
  const cardId = typeof item.cardId === "string" ? item.cardId : fallbackCardId;
  return { id, text, updatedAt, cardId };
}

export function notesFromUnknown(value: unknown, at = new Date().toISOString()): PrivateNote[] {
  if (typeof value === "string") {
    const text = verbatimText(value);
    return text ? [{ id: `note-import-${at}`, text, updatedAt: at, cardId: null }] : [];
  }
  if (Array.isArray(value)) {
    const notes: PrivateNote[] = [];
    value.forEach((item, index) => {
      const note = noteFromUnknownItem(item, index, at);
      if (note) notes.push(note);
    });
    return notes;
  }
  if (!isRecord(value)) return [];
  if ("notes" in value) return notesFromUnknown(value.notes, at);
  if (textFromNoteLike(value) && ("text" in value || "content" in value || "body" in value)) {
    const note = noteFromUnknownItem(value, 0, at);
    return note ? [note] : [];
  }
  const notes: PrivateNote[] = [];
  Object.entries(value).forEach(([key, item], index) => {
    const note = noteFromUnknownItem(item, index, at, key);
    if (note) notes.push(note);
  });
  return notes;
}

export function mergeNotes(existing: PrivateNote[], incoming: PrivateNote[]): PrivateNote[] {
  const seen = new Set(existing.map((note) => note.text));
  const merged = [...existing];
  for (const note of incoming) {
    if (seen.has(note.text)) continue;
    merged.push(note);
    seen.add(note.text);
  }
  return merged;
}
