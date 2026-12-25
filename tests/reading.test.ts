import { beforeEach, describe, expect, it } from "vitest";
import { readingRatio } from "../lib/readingProgress";
import { resolveLeading, resolveTone } from "../lib/resolve";
import {
  probeLocalStorage,
  readA11y,
  readLeading,
  readTone,
  resetMemoryStorage,
  saveA11y,
  saveLeading,
  saveTone,
  wipeLocalData,
} from "../lib/storage";

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    get length() {
      return map.size;
    },
  };
}

describe("reading preferences", () => {
  beforeEach(() => resetMemoryStorage());

  it("accepts known values and falls back to defaults for anything else", () => {
    expect(resolveLeading("relaxed")).toBe("relaxed");
    expect(resolveLeading("standard")).toBe("standard");
    expect(resolveTone("warm")).toBe("warm");
    expect(resolveTone("default")).toBe("default");
    for (const bad of [null, undefined, "", "RELAXED", "sepia"]) {
      expect(resolveLeading(bad)).toBe("standard");
      expect(resolveTone(bad)).toBe("default");
    }
  });

  it("persists under the outverge.v4 namespace and keeps the a11y key", () => {
    const storage = fakeStorage();
    saveLeading(storage, "relaxed");
    saveTone(storage, "warm");
    saveA11y(storage, "large-text");
    expect(storage.getItem("outverge.v4.leading")).toBe("relaxed");
    expect(storage.getItem("outverge.v4.tone")).toBe("warm");
    expect(storage.getItem("outverge.v4.a11y")).toBe("large-text");
    resetMemoryStorage();
    expect(readLeading(storage)).toBe("relaxed");
    expect(readTone(storage)).toBe("warm");
    expect(readA11y(storage)).toBe("large-text");
  });

  it("keeps preferences for the session when writes fail", () => {
    const storage = fakeStorage();
    storage.setItem = () => {
      throw new Error("blocked");
    };
    const probed = probeLocalStorage(storage);
    saveLeading(probed.storage, "relaxed");
    saveTone(probed.storage, "warm");
    expect(readLeading(probed.storage)).toBe("relaxed");
    expect(readTone(probed.storage)).toBe("warm");
  });

  it("removes them in the local wipe and leaves unrelated keys alone", () => {
    const storage = fakeStorage({ "other-app": "keep" });
    saveLeading(storage, "relaxed");
    saveTone(storage, "warm");
    wipeLocalData(storage);
    expect(readLeading(storage)).toBeNull();
    expect(readTone(storage)).toBeNull();
    expect(storage.getItem("other-app")).toBe("keep");
  });
});

describe("reading progress", () => {
  const page = { articleTop: 100, articleHeight: 2900, viewportHeight: 1000 };

  it("runs from 0 to 1 and stays within range", () => {
    expect(readingRatio({ ...page, scrollY: 0 })).toBe(0);
    expect(readingRatio({ ...page, scrollY: 1000 })).toBe(0.5);
    expect(readingRatio({ ...page, scrollY: 1999.4 })).toBe(1);
    expect(readingRatio({ ...page, scrollY: 5000 })).toBe(1);
    expect(readingRatio({ ...page, scrollY: -80 })).toBe(0);
  });

  it("is complete when the whole article already fits in the viewport", () => {
    expect(readingRatio({ ...page, articleHeight: 300, scrollY: 0 })).toBe(1);
  });
});
