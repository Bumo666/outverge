const KEY = "outverge.v4.seenCards";

export function createExploreSession(storage: () => Pick<Storage, "getItem" | "setItem" | "removeItem"> = () => window.sessionStorage) {
  const seen = new Set<string>();
  let loaded = false;

  function load() {
    if (loaded) return;
    loaded = true;
    try {
      const ids: unknown = JSON.parse(storage().getItem(KEY) ?? "[]");
      if (Array.isArray(ids)) {
        for (const id of ids) if (typeof id === "string") seen.add(id);
      }
    } catch {
      // Storage access and malformed session data must never block navigation.
    }
  }

  function remember(ids: string[]) {
    load();
    for (const id of ids) seen.add(id);
    try {
      storage().setItem(KEY, JSON.stringify([...seen]));
    } catch {
      // The set remains authoritative for this page even after a quota error.
    }
  }

  function take(ids: string[], limit = ids.length) {
    load();
    const next = [...new Set(ids)].filter((id) => !seen.has(id)).slice(0, limit);
    remember(next);
    return next;
  }

  function clear() {
    seen.clear();
    loaded = true;
    try {
      storage().removeItem(KEY);
    } catch {
      // Only the in-memory session is available.
    }
  }

  return { remember, take, clear };
}
