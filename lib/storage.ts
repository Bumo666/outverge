import { mergeNotes, notesFromUnknown } from "./notes";
import {
  DEFAULT_FIRST_CARD_ID,
  LEGACY_PREFIX,
  STORAGE_PREFIX,
  type Mood,
  type PracticeLog,
  type PrivateNote,
  type UserState,
} from "./types";

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
};

export type StoreReason = "ok" | "unavailable" | "security" | "quota" | "corrupt" | "write-fail";

export type StoreStatus = {
  mode: "localStorage" | "memory";
  reason: StoreReason;
  degraded: boolean;
};

const memory = new Map<string, string>();
const quarantined = new Map<string, string>();
let sessionStatus: StoreStatus = { mode: "localStorage", reason: "ok", degraded: false };

export function currentStoreStatus(): StoreStatus {
  return sessionStatus;
}

function rememberStatus(status: StoreStatus) {
  if (status.degraded || !sessionStatus.degraded) sessionStatus = status;
}

export const memoryStorage: StorageLike = {
  getItem(key) {
    return memory.has(key) ? memory.get(key)! : null;
  },
  setItem(key, value) {
    memory.set(key, value);
  },
  removeItem(key) {
    memory.delete(key);
  },
  key(index) {
    return Array.from(memory.keys())[index] ?? null;
  },
  get length() {
    return memory.size;
  },
};

export function resetMemoryStorage() {
  memory.clear();
  quarantined.clear();
  sessionStatus = { mode: "localStorage", reason: "ok", degraded: false };
}

export function quarantinedRaw(key: string): string | null {
  return quarantined.get(key) ?? null;
}

function classifyError(error: unknown): StoreReason {
  const name = error && typeof error === "object" && "name" in error ? String((error as { name: string }).name) : "";
  if (name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED") return "quota";
  if (name === "SecurityError") return "security";
  return "unavailable";
}

function readBrowserLocalStorage(): StorageLike | null {
  const root = typeof window !== "undefined" ? window : globalThis;
  return (root as { localStorage?: StorageLike }).localStorage ?? null;
}

function overlayStorage(local: StorageLike, writable: boolean): StorageLike {
  let canWrite = writable;
  return {
    getItem(key) {
      if (memory.has(key)) return memory.get(key)!;
      try {
        return local.getItem(key);
      } catch {
        return memory.has(key) ? memory.get(key)! : null;
      }
    },
    setItem(key, value) {
      memory.set(key, value);
      if (!canWrite) {
        const error = new Error("write failed");
        error.name = sessionStatus.reason === "quota" ? "QuotaExceededError" : "SecurityError";
        throw error;
      }
      try {
        local.setItem(key, value);
      } catch (error) {
        canWrite = false;
        rememberStatus(okStatus("memory", classifyError(error) === "unavailable" ? "write-fail" : classifyError(error)));
        throw error;
      }
    },
    removeItem(key) {
      memory.delete(key);
      try {
        local.removeItem(key);
      } catch {
        canWrite = false;
      }
    },
    key(index) {
      try {
        return local.key(index);
      } catch {
        return Array.from(memory.keys())[index] ?? null;
      }
    },
    get length() {
      try {
        return local.length;
      } catch {
        return memory.size;
      }
    },
  };
}

function okStatus(mode: StoreStatus["mode"], reason: StoreReason = "ok"): StoreStatus {
  return { mode, reason, degraded: mode === "memory" || reason !== "ok" };
}

export function probeLocalStorage(candidate?: StorageLike | null): {
  storage: StorageLike;
  status: StoreStatus;
} {
  try {
    const source = candidate === undefined ? readBrowserLocalStorage() : candidate;
    if (!source) {
      const status = okStatus("memory", "unavailable");
      rememberStatus(status);
      return { storage: memoryStorage, status };
    }
    const probeKey = `${STORAGE_PREFIX}__probe`;
    try {
      source.getItem(probeKey);
    } catch (error) {
      const status = okStatus("memory", classifyError(error));
      rememberStatus(status);
      return { storage: memoryStorage, status };
    }
    try {
      source.setItem(probeKey, "1");
      source.removeItem(probeKey);
      const status = okStatus("localStorage", "ok");
      rememberStatus(status);
      return { storage: overlayStorage(source, true), status };
    } catch (error) {
      const reason = classifyError(error);
      const status = okStatus("memory", reason === "unavailable" ? "write-fail" : reason);
      rememberStatus(status);
      return { storage: overlayStorage(source, false), status };
    }
  } catch (error) {
    const status = okStatus("memory", classifyError(error));
    rememberStatus(status);
    return { storage: memoryStorage, status };
  }
}

function safeGet(storage: StorageLike, key: string): { value: string | null; error?: StoreReason } {
  try {
    return { value: storage.getItem(key) };
  } catch (error) {
    return { value: memoryStorage.getItem(key), error: classifyError(error) };
  }
}

function safeSet(storage: StorageLike, key: string, value: string): StoreStatus {
  try {
    storage.setItem(key, value);
    memoryStorage.setItem(key, value);
    return okStatus(storage === memoryStorage ? "memory" : "localStorage", storage === memoryStorage ? "unavailable" : "ok");
  } catch (error) {
    memoryStorage.setItem(key, value);
    return okStatus("memory", classifyError(error) === "unavailable" ? "write-fail" : classifyError(error));
  }
}

function safeRemove(storage: StorageLike, key: string) {
  try {
    storage.removeItem(key);
  } catch {
    /* keep going in memory */
  }
  memoryStorage.removeItem(key);
}

export function emptyState(): UserState {
  return {
    notes: [],
    practice: {},
    revisit: {},
    pathProgress: {},
    mood: null,
    lastCardId: null,
    seenFirstVisit: false,
    advancedPool: false,
    archivedLegacy: [],
    archivedTimes: {},
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readJsonField<T>(
  storage: StorageLike,
  key: string,
  fallback: T,
  validate: (value: unknown) => value is T,
): { value: T; corrupt: boolean; reason?: StoreReason } {
  const read = safeGet(storage, key);
  if (read.error) return { value: fallback, corrupt: false, reason: read.error };
  if (!read.value) return { value: fallback, corrupt: false };
  try {
    const parsed = JSON.parse(read.value) as unknown;
    if (!validate(parsed)) {
      quarantined.set(key, read.value);
      memoryStorage.setItem(`${key}__corrupt`, read.value);
      return { value: fallback, corrupt: true, reason: "corrupt" };
    }
    return { value: parsed, corrupt: false };
  } catch {
    quarantined.set(key, read.value);
    memoryStorage.setItem(`${key}__corrupt`, read.value);
    return { value: fallback, corrupt: true, reason: "corrupt" };
  }
}

function isPracticeLog(value: unknown): value is PracticeLog {
  if (!isRecord(value)) return false;
  return Object.values(value).every((item) => isRecord(item) && typeof item.at === "string");
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isPathProgress(value: unknown): value is Record<string, string[]> {
  if (!isRecord(value)) return false;
  return Object.values(value).every((item) => isStringArray(item));
}

function readNotes(storage: StorageLike): { notes: PrivateNote[]; corrupt: boolean; reason?: StoreReason } {
  const read = safeGet(storage, `${STORAGE_PREFIX}notes`);
  if (read.error) return { notes: [], corrupt: false, reason: read.error };
  if (!read.value) return { notes: [], corrupt: false };
  const raw = read.value;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed === "string" || Array.isArray(parsed)) {
      return { notes: notesFromUnknown(parsed), corrupt: false };
    }
    quarantined.set(`${STORAGE_PREFIX}notes`, raw);
    return { notes: [], corrupt: true, reason: "corrupt" };
  } catch {
    if (raw.trim() && !raw.trim().startsWith("{") && !raw.trim().startsWith("[")) {
      return { notes: notesFromUnknown(raw), corrupt: false };
    }
    quarantined.set(`${STORAGE_PREFIX}notes`, raw);
    memoryStorage.setItem(`${STORAGE_PREFIX}notes__corrupt`, raw);
    return { notes: [], corrupt: true, reason: "corrupt" };
  }
}

function parseLegacyNotesRaw(raw: string, at: string): PrivateNote[] {
  try {
    return notesFromUnknown(JSON.parse(raw) as unknown, at);
  } catch {
    return notesFromUnknown(raw, at);
  }
}

function collectLegacyNotes(storage: StorageLike, at = new Date().toISOString()): PrivateNote[] {
  const keys: string[] = [];
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key) keys.push(key);
    }
  } catch {
    /* fall through to the known legacy notes key */
  }
  if (!keys.includes(`${LEGACY_PREFIX}notes`)) keys.push(`${LEGACY_PREFIX}notes`);
  const noteKeys = keys.filter(
    (key) => key.startsWith(LEGACY_PREFIX) && !key.startsWith(STORAGE_PREFIX) && /note/i.test(key),
  );
  const collected: PrivateNote[] = [];
  for (const key of noteKeys) {
    const raw = safeGet(storage, key).value;
    if (!raw) continue;
    collected.push(...parseLegacyNotesRaw(raw, at));
  }
  const stateRaw = safeGet(storage, `${LEGACY_PREFIX}state`).value;
  if (stateRaw) {
    try {
      const parsed = JSON.parse(stateRaw) as unknown;
      if (isRecord(parsed) && "notes" in parsed) collected.push(...notesFromUnknown(parsed.notes, at));
    } catch {
      /* ignore */
    }
  }
  return mergeNotes([], collected);
}

export function migrateLegacy(storage: StorageLike, current: UserState): UserState {
  const already = safeGet(storage, `${STORAGE_PREFIX}migrated`).value === "1";
  const notesMigrated = safeGet(storage, `${STORAGE_PREFIX}notesMigrated`).value === "1";
  if (already && notesMigrated) return current;

  const next: UserState = {
    ...current,
    notes: [...current.notes],
    practice: { ...current.practice },
    revisit: { ...current.revisit },
    pathProgress: { ...current.pathProgress },
    archivedLegacy: [...current.archivedLegacy],
  };

  if (!notesMigrated) {
    if (!already || next.notes.length === 0) {
      next.notes = mergeNotes(next.notes, collectLegacyNotes(storage));
    }
    safeSet(storage, `${STORAGE_PREFIX}notesMigrated`, "1");
  }

  if (!already) {
    const legacyPracticeRaw =
      safeGet(storage, `${LEGACY_PREFIX}practice`).value ||
      safeGet(storage, `${LEGACY_PREFIX}completions`).value ||
      safeGet(storage, `${LEGACY_PREFIX}tried`).value;
    if (legacyPracticeRaw) {
      try {
        const parsed = JSON.parse(legacyPracticeRaw) as Record<string, unknown> | string[];
        const ids = Array.isArray(parsed) ? parsed : Object.keys(parsed);
        for (const id of ids) {
          if (typeof id === "string") next.archivedLegacy.push(`practice:${id}`);
        }
      } catch {
        /* ignore malformed legacy practice */
      }
    }
    next.archivedLegacy = [...new Set(next.archivedLegacy)];
    safeSet(storage, `${STORAGE_PREFIX}migrated`, "1");
  }

  return next;
}

export function loadState(storage: StorageLike): { state: UserState; status: StoreStatus } {
  const notes = readNotes(storage);
  const practice = readJsonField(storage, `${STORAGE_PREFIX}practice`, {}, isPracticeLog);
  const revisit = readJsonField(storage, `${STORAGE_PREFIX}revisit`, {}, isPracticeLog);
  const pathProgress = readJsonField(storage, `${STORAGE_PREFIX}pathProgress`, {}, isPathProgress);
  const times = readJsonField(storage, `${STORAGE_PREFIX}archivedTimes`, {}, isPracticeLog);
  const archived = readJsonField(storage, `${STORAGE_PREFIX}archivedLegacy`, [], isStringArray);
  const moodRaw = safeGet(storage, `${STORAGE_PREFIX}mood`).value;
  const loaded: UserState = {
    notes: notes.notes,
    practice: practice.value,
    revisit: revisit.value,
    pathProgress: pathProgress.value,
    mood: (moodRaw as Mood | null) || null,
    lastCardId: safeGet(storage, `${STORAGE_PREFIX}lastCardId`).value,
    seenFirstVisit: safeGet(storage, `${STORAGE_PREFIX}seenFirstVisit`).value === "1",
    advancedPool: safeGet(storage, `${STORAGE_PREFIX}advancedPool`).value === "1",
    archivedLegacy: archived.value,
    archivedTimes: times.value,
  };
  const migrated = migrateLegacy(storage, loaded);
  const corrupt = notes.corrupt || practice.corrupt || revisit.corrupt || pathProgress.corrupt || archived.corrupt || times.corrupt;
  const readError = notes.reason || practice.reason || revisit.reason;
  let status: StoreStatus;
  if (corrupt) status = okStatus(storage === memoryStorage ? "memory" : "localStorage", "corrupt");
  else if (readError) status = okStatus("memory", readError);
  else if (sessionStatus.degraded) status = sessionStatus;
  else if (storage === memoryStorage) status = okStatus("memory", "unavailable");
  else status = okStatus("localStorage", "ok");
  rememberStatus(status);
  return { state: migrated, status };
}

export function saveState(storage: StorageLike, state: UserState): StoreStatus {
  const writes: StoreStatus[] = [];
  const put = (key: string, value: string) => {
    writes.push(safeSet(storage, key, value));
  };
  put(`${STORAGE_PREFIX}notes`, JSON.stringify(state.notes));
  put(`${STORAGE_PREFIX}practice`, JSON.stringify(state.practice));
  put(`${STORAGE_PREFIX}revisit`, JSON.stringify(state.revisit));
  put(`${STORAGE_PREFIX}pathProgress`, JSON.stringify(state.pathProgress));
  put(`${STORAGE_PREFIX}archivedTimes`, JSON.stringify(state.archivedTimes));
  put(`${STORAGE_PREFIX}archivedLegacy`, JSON.stringify(state.archivedLegacy));
  if (state.mood) put(`${STORAGE_PREFIX}mood`, state.mood);
  else safeRemove(storage, `${STORAGE_PREFIX}mood`);
  if (state.lastCardId) put(`${STORAGE_PREFIX}lastCardId`, state.lastCardId);
  put(`${STORAGE_PREFIX}seenFirstVisit`, state.seenFirstVisit ? "1" : "0");
  put(`${STORAGE_PREFIX}advancedPool`, state.advancedPool ? "1" : "0");
  const failed = writes.find((item) => item.degraded);
  const status = failed ?? okStatus(storage === memoryStorage ? "memory" : "localStorage", storage === memoryStorage ? "unavailable" : "ok");
  rememberStatus(status);
  return status;
}

export function saveLang(storage: StorageLike, lang: string) {
  safeSet(storage, `${STORAGE_PREFIX}lang`, lang);
}

export function saveRegion(storage: StorageLike, region: string) {
  safeSet(storage, `${STORAGE_PREFIX}region`, region);
}

export function saveA11y(storage: StorageLike, a11y: string) {
  safeSet(storage, `${STORAGE_PREFIX}a11y`, a11y);
}

export function saveLeading(storage: StorageLike, leading: string) {
  safeSet(storage, `${STORAGE_PREFIX}leading`, leading);
}

export function saveTone(storage: StorageLike, tone: string) {
  safeSet(storage, `${STORAGE_PREFIX}tone`, tone);
}

export function readLang(storage: StorageLike): string | null {
  return safeGet(storage, `${STORAGE_PREFIX}lang`).value ?? memoryStorage.getItem(`${STORAGE_PREFIX}lang`);
}

export function readRegion(storage: StorageLike): string | null {
  return safeGet(storage, `${STORAGE_PREFIX}region`).value ?? memoryStorage.getItem(`${STORAGE_PREFIX}region`);
}

export function readA11y(storage: StorageLike): string | null {
  return safeGet(storage, `${STORAGE_PREFIX}a11y`).value ?? memoryStorage.getItem(`${STORAGE_PREFIX}a11y`);
}

export function readLeading(storage: StorageLike): string | null {
  return safeGet(storage, `${STORAGE_PREFIX}leading`).value ?? memoryStorage.getItem(`${STORAGE_PREFIX}leading`);
}

export function readTone(storage: StorageLike): string | null {
  return safeGet(storage, `${STORAGE_PREFIX}tone`).value ?? memoryStorage.getItem(`${STORAGE_PREFIX}tone`);
}

export function wipeLocalData(storage: StorageLike) {
  const keys: string[] = [];
  try {
    for (let i = 0; i < storage.length; i += 1) {
      const key = storage.key(i);
      if (key && (key.startsWith(STORAGE_PREFIX) || key.startsWith(LEGACY_PREFIX))) keys.push(key);
    }
  } catch {
    /* ignore */
  }
  keys.forEach((key) => safeRemove(storage, key));
  Array.from(memory.keys())
    .filter((key) => key.startsWith(STORAGE_PREFIX) || key.startsWith(LEGACY_PREFIX))
    .forEach((key) => memory.delete(key));
}

export function firstCardId(state: UserState, urlCard?: string | null, knownIds?: Set<string>): string {
  if (urlCard && (!knownIds || knownIds.has(urlCard))) return urlCard;
  if (!state.seenFirstVisit) return DEFAULT_FIRST_CARD_ID;
  return state.lastCardId && (!knownIds || knownIds.has(state.lastCardId)) ? state.lastCardId : DEFAULT_FIRST_CARD_ID;
}
