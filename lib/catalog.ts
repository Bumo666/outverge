import pack from "@/data/content-pack.json";
import type { Card, ContentPack, Lang, Mood, Region, Source } from "./types";
import { DEFAULT_FIRST_CARD_ID } from "./types";

export const CONTENT = pack as ContentPack;
export const CARDS = CONTENT.cards;
export const CARD_IDS = new Set(CARDS.map((card) => card.card_id));
export const CONCEPT_TO_CARD = new Map(CARDS.map((card) => [card.concept_id, card.card_id]));

export function getCard(idOrConcept: string | null | undefined): Card | undefined {
  if (!idOrConcept) return undefined;
  return (
    CARDS.find((card) => card.card_id === idOrConcept) ||
    CARDS.find((card) => card.concept_id === idOrConcept) ||
    CARDS.find((card) => card.card_id === `v4-${idOrConcept}`) ||
    CARDS.find((card) => card.card_id === `v41-${idOrConcept}`)
  );
}

export function resolveCardId(idOrConcept: string | null | undefined): string | null {
  return getCard(idOrConcept)?.card_id ?? null;
}

export function starterCards(): Card[] {
  const ids = CONTENT.pool_design.pools.starter.card_ids;
  return ids.map((id) => getCard(id)).filter((card): card is Card => Boolean(card));
}

export function rotationCards(includeAdvanced: boolean): Card[] {
  const starter = starterCards();
  if (!includeAdvanced) return starter;
  const advanced = CONTENT.pool_design.pools.advanced.card_ids
    .map((id) => getCard(id))
    .filter((card): card is Card => Boolean(card));
  return [...starter, ...advanced];
}

export function cardsForMood(mood: Mood | null, includeAdvanced = false): Card[] {
  const pool = rotationCards(includeAdvanced);
  if (!mood || mood === "any") return pool;
  if (mood === "opportunity") return pool.filter((card) => card.category === "opportunity");
  if (mood === "cross") return pool.filter((card) => card.category === "cross_disciplinary");
  if (mood === "humanities") return pool.filter((card) => card.category === "humanities_design");
  return pool.filter((card) => card.category === "pure_curiosity");
}

export function nextCardId(currentId: string, mood: Mood | null, perspective = false, includeAdvanced = false): string {
  const pool = cardsForMood(mood, includeAdvanced);
  const current = getCard(currentId) ?? CARDS[0];
  if (perspective) {
    const others = rotationCards(includeAdvanced).filter((card) => card.category !== current.category);
    const idx = Math.max(0, others.findIndex((card) => card.order > current.order));
    return (others[idx] ?? others[0] ?? CARDS[0]).card_id;
  }
  const index = pool.findIndex((card) => card.card_id === current.card_id);
  const next = pool[(index + 1) % pool.length] ?? pool[0];
  return next.card_id;
}

export function dailyCardId(
  _isoDate: string,
  firstVisit: boolean,
  urlCard?: string | null,
  lastCardId?: string | null,
): string {
  const fromUrl = resolveCardId(urlCard);
  if (fromUrl) return fromUrl;
  if (firstVisit) return DEFAULT_FIRST_CARD_ID;
  if (lastCardId && CARD_IDS.has(lastCardId)) return lastCardId;
  return DEFAULT_FIRST_CARD_ID;
}

function sourceLangRank(source: Source, lang: Lang): number {
  const sourceLang = source.source_language || "";
  if (lang === "zh") {
    if (sourceLang === "zh" || sourceLang.startsWith("zh")) return 0;
    return 1;
  }
  if (sourceLang === "en") return 0;
  return 1;
}

function regionMatch(source: Source, region: Region): number {
  const scope = source.region_scope || "";
  const country = (source.country_or_system || "").toLowerCase();
  if (region === "global") {
    if (scope === "global") return 0;
    if (scope === "us-reference") return 2;
    return 1;
  }
  if (region === "china") return scope === "cn-campus" || country.includes("china") ? 0 : 2;
  if (region === "uk") return scope === "uk" || country.includes("uk") || country.includes("united kingdom") ? 0 : 2;
  if (region === "switzerland") return country.includes("switzerland") || scope === "switzerland" ? 0 : 2;
  if (region === "france") return country.includes("france") || scope === "france" ? 0 : 2;
  if (region === "united-states") {
    return scope === "us-reference" || country.includes("united states") || country.includes("us ") ? 0 : 2;
  }
  return 1;
}

export function sourcesForRegion(card: Card, region: Region, lang: Lang) {
  const rank = (source: Source) => {
    const langRank = sourceLangRank(source, lang);
    if (region === "global") {
      const scopeRank = source.region_scope === "us-reference" ? 1 : 0;
      return langRank * 10 + scopeRank;
    }
    return regionMatch(source, region) * 10 + langRank;
  };
  return [...card.sources].sort((a, b) => rank(a) - rank(b));
}

export function otherRegionSources(card: Card, region: Region, lang: Lang) {
  return sourcesForRegion(card, region, lang).filter((source) => regionMatch(source, region) !== 0);
}

export function allVerifiedUrls(): string[] {
  const urls = new Set<string>();
  CARDS.forEach((card) => card.sources.forEach((source) => urls.add(source.url)));
  CONTENT.non_stem_route.branches.forEach((branch) => branch.sources.forEach((source) => urls.add(source.url)));
  CONTENT.paths.forEach((path) => path.source_urls.forEach((url) => urls.add(url)));
  CONTENT.explore_v41.events.forEach((event) => {
    urls.add(event.real_case.zh.url);
    urls.add(event.real_case.en.url);
  });
  return [...urls];
}

export function sourceRoleLabel(role: string | undefined, lang: Lang): string {
  const vocab = CONTENT.source_role_vocabulary[role || ""] ;
  if (!vocab) return role || "";
  const full = vocab[lang];
  if (role === "direct_case") return lang === "zh" ? "直接案例" : "Direct case";
  if (role === "similar_case") return lang === "zh" ? "类似案例" : "Similar case";
  if (role === "mechanism") return lang === "zh" ? "原理解释" : "Mechanism / guide";
  if (role === "site_exercise") return lang === "zh" ? "本站练习" : "Site exercise";
  return full;
}
