import type { A11yMode, Lang, Leading, Region, Tone } from "./types";

export const LANGS: Lang[] = ["zh", "en"];
export const REGIONS: Region[] = ["global", "china", "uk", "switzerland", "france", "united-states"];
export const A11Y_MODES: A11yMode[] = ["default", "large-text", "high-contrast"];

const LEGACY_REGION: Record<string, Region> = {
  "cn-campus": "china",
  "en-non-us": "uk",
  "us-reference": "united-states",
  us: "united-states",
  global: "global",
  china: "china",
  uk: "uk",
  switzerland: "switzerland",
  france: "france",
  "united-states": "united-states",
};

export function isLang(value: string | null | undefined): value is Lang {
  return value === "zh" || value === "en";
}

export function normalizeRegion(value: string | null | undefined): Region | null {
  if (!value) return null;
  return LEGACY_REGION[value] ?? null;
}

export function isRegion(value: string | null | undefined): value is Region {
  return normalizeRegion(value) === value;
}

export function isA11y(value: string | null | undefined): value is A11yMode {
  return value === "default" || value === "large-text" || value === "high-contrast";
}

export function langFromNavigator(navigatorLanguage: string | null | undefined): Lang | null {
  if (!navigatorLanguage) return null;
  const lower = navigatorLanguage.toLowerCase();
  if (lower.startsWith("zh")) return "zh";
  if (lower.startsWith("en")) return "en";
  return null;
}

export function resolveLang(input: {
  urlLang?: string | null;
  savedLang?: string | null;
  navigatorLanguage?: string | null;
}): Lang {
  if (isLang(input.urlLang)) return input.urlLang;
  if (isLang(input.savedLang)) return input.savedLang;
  const fromNav = langFromNavigator(input.navigatorLanguage);
  if (fromNav) return fromNav;
  return "en";
}

export function resolveRegion(input: {
  urlRegion?: string | null;
  savedRegion?: string | null;
}): Region {
  return normalizeRegion(input.urlRegion) ?? normalizeRegion(input.savedRegion) ?? "global";
}

export function resolveA11y(input: { urlA11y?: string | null; savedA11y?: string | null }): A11yMode {
  if (isA11y(input.urlA11y)) return input.urlA11y;
  if (isA11y(input.savedA11y)) return input.savedA11y;
  return "default";
}

/** Line spacing and paper tone are device-only preferences, so they have no URL parameter. */
export function resolveLeading(saved?: string | null): Leading {
  return saved === "relaxed" ? "relaxed" : "standard";
}

export function resolveTone(saved?: string | null): Tone {
  return saved === "warm" ? "warm" : "default";
}

export function parseQuery(search: string): Record<string, string> {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const out: Record<string, string> = {};
  params.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

export function buildQuery(base: Record<string, string | null | undefined>): string {
  const params = new URLSearchParams();
  Object.entries(base).forEach(([key, value]) => {
    if (value) params.set(key, value);
  });
  const q = params.toString();
  return q ? `?${q}` : "";
}
