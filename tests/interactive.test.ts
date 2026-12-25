import { describe, expect, it } from "vitest";
import { getCard } from "../lib/catalog";
import {
  CONFOUNDING_COPY,
  CONFOUNDING_POINTS,
  CONFOUNDING_STATS,
  FLAGSHIP_CARD_IDS,
  METRO_COPY,
  METRO_LINES,
  METRO_STATIONS,
  MUSEUM_COPY,
  chooseConfoundingGuess,
  clampMorph,
  evaluateMuseumDraft,
  flagshipKindForCard,
  getMetroStation,
  initialConfoundingState,
  initialMetroState,
  initialMuseumState,
  linearRegression,
  metroLinePolyline,
  metroRiverPath,
  resetConfoundingState,
  segmentAngleDegrees,
  selectMetroStation,
  selectMuseumLabel,
  setConfoundingViewMode,
  setMetroMorph,
  stationPosition,
  toggleMuseumExercise,
  updateMuseumDraft,
} from "../lib/interactive";

describe("flagship interactive registry", () => {
  it("maps all 3 flagship modules to existing catalog cards with verified sources", () => {
    const expected: [string, string][] = [
      [FLAGSHIP_CARD_IDS.museumLabel, "museumLabel"],
      [FLAGSHIP_CARD_IDS.transitMap, "transitMap"],
      [FLAGSHIP_CARD_IDS.confounding, "confounding"],
    ];
    for (const [cardId, kind] of expected) {
      expect(flagshipKindForCard(cardId)).toBe(kind);
      const card = getCard(cardId);
      expect(card).toBeDefined();
      expect(card!.sources.length).toBeGreaterThan(0);
    }
    expect(flagshipKindForCard("v4-cur-penguin-huddle")).toBeNull();
  });
});

describe("flagship #1: museum interpretation state & copy", () => {
  it("reveals when switching to Label B and keeps reveal unlocked when returning to Label A", () => {
    const s0 = initialMuseumState();
    expect(s0).toEqual({ selected: "A", revealed: false, exerciseOpen: false, draft: "" });

    const s1 = selectMuseumLabel(s0, "B");
    expect(s1.selected).toBe("B");
    expect(s1.revealed).toBe(true);

    const s2 = selectMuseumLabel(s1, "A");
    expect(s2.selected).toBe("A");
    expect(s2.revealed).toBe(true);
  });

  it("toggles the optional writing exercise and evaluates EN/ZH drafts accurately", () => {
    const s0 = toggleMuseumExercise(initialMuseumState());
    expect(s0.exerciseOpen).toBe(true);
    expect(toggleMuseumExercise(s0).exerciseOpen).toBe(false);

    const sDraft = updateMuseumDraft(s0, "Look at the chipped paint near the mug handle.");
    expect(sDraft.draft).toContain("chipped paint");

    expect(evaluateMuseumDraft("   ", "en").status).toBe("empty");
    expect(evaluateMuseumDraft("Look at the chipped paint near the handle.", "en")).toMatchObject({
      count: 8,
      limit: 30,
      withinLimit: true,
      status: "concise",
    });

    const longEn = Array.from({ length: 31 }, (_, i) => `word${i}`).join(" ");
    expect(evaluateMuseumDraft(longEn, "en")).toMatchObject({
      count: 31,
      withinLimit: false,
      status: "long",
    });

    expect(evaluateMuseumDraft("看杯沿那一小块磨掉的漆，每天早八前都会攥着它出门。", "zh")).toMatchObject({
      withinLimit: true,
      status: "concise",
    });
    expect(evaluateMuseumDraft("字".repeat(46), "zh")).toMatchObject({
      count: 46,
      limit: 45,
      withinLimit: false,
      status: "long",
    });
  });

  it("ships non-empty EN and ZH strings for all static copy", () => {
    for (const [key, entry] of Object.entries(MUSEUM_COPY)) {
      if (key === "exerciseCount") continue;
      const loc = entry as { zh: string; en: string };
      expect(loc.zh.trim().length).toBeGreaterThan(0);
      expect(loc.en.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("flagship #2: metro map topology geometry & state", () => {
  it("clamps morph values and updates selected station", () => {
    const s0 = initialMetroState();
    expect(s0.morph).toBe(0);
    expect(clampMorph(-25)).toBe(0);
    expect(clampMorph(140)).toBe(100);
    expect(clampMorph(Number.NaN)).toBe(0);
    expect(setMetroMorph(s0, 52.6).morph).toBe(53);
    expect(selectMetroStation(s0, "central").selectedStation).toBe("central");
  });

  it("locks every schematic track segment strictly to 0, 45, or 90 degrees", () => {
    for (const line of METRO_LINES) {
      for (let i = 0; i < line.stations.length - 1; i++) {
        const a = stationPosition(getMetroStation(line.stations[i]), 100);
        const b = stationPosition(getMetroStation(line.stations[i + 1]), 100);
        const angle = segmentAngleDegrees(a, b);
        expect([0, 45, 90]).toContain(angle);
      }
      expect(metroLinePolyline(line, 0).split(" ")).toHaveLength(line.stations.length);
      expect(metroLinePolyline(line, 50).split(" ")).toHaveLength(line.stations.length);
      expect(metroLinePolyline(line, 100).split(" ")).toHaveLength(line.stations.length);
    }
    expect(metroRiverPath(0).startsWith("M ")).toBe(true);
    expect(metroRiverPath(100).startsWith("M ")).toBe(true);
  });

  it("expands the cramped downtown core while compressing outer suburban spans", () => {
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    const oldGate = getMetroStation("old-gate");
    const central = getMetroStation("central");
    const westPier = getMetroStation("west-pier");

    const coreGeo = dist(oldGate.geo, central.geo);
    const coreSchematic = dist(oldGate.schematic, central.schematic);
    expect(coreSchematic).toBeGreaterThan(coreGeo * 2);

    const outerGeo = dist(westPier.geo, oldGate.geo);
    const outerSchematic = dist(westPier.schematic, oldGate.schematic);
    expect(outerSchematic).toBeLessThan(outerGeo);
  });

  it("has complete bilingual labels and explanations for all stations and copy", () => {
    expect(METRO_STATIONS).toHaveLength(10);
    for (const station of METRO_STATIONS) {
      expect(station.name.zh.trim().length).toBeGreaterThan(0);
      expect(station.name.en.trim().length).toBeGreaterThan(0);
      expect(station.detail.zh.trim().length).toBeGreaterThan(0);
      expect(station.detail.en.trim().length).toBeGreaterThan(0);
      expect(station.distanceCompare.zh.trim().length).toBeGreaterThan(0);
      expect(station.distanceCompare.en.trim().length).toBeGreaterThan(0);
    }
    for (const entry of Object.values(METRO_COPY)) {
      expect(entry.zh.trim().length).toBeGreaterThan(0);
      expect(entry.en.trim().length).toBeGreaterThan(0);
    }
  });
});

describe("flagship #3: confounding variables state & statistics", () => {
  it("enforces guess-first before allowing pooled/split toggles and resets cleanly", () => {
    const s0 = initialConfoundingState();
    expect(s0).toEqual({ guess: null, revealed: false, viewMode: "pooled" });

    // Cannot toggle before guessing
    expect(setConfoundingViewMode(s0, "split")).toEqual(s0);

    // Guessing reveals and switches straight to split view
    const s1 = chooseConfoundingGuess(s0, "causal");
    expect(s1).toEqual({ guess: "causal", revealed: true, viewMode: "split" });

    // After reveal, user can compare pooled vs split freely
    const s2 = setConfoundingViewMode(s1, "pooled");
    expect(s2.viewMode).toBe("pooled");
    expect(setConfoundingViewMode(s2, "split").viewMode).toBe("split");

    // Reset returns to clean initial state
    expect(resetConfoundingState()).toEqual(s0);
  });

  it("shows strong pooled upward trend that flattens within each hidden group", () => {
    expect(CONFOUNDING_POINTS).toHaveLength(24);
    expect(CONFOUNDING_STATS.pooled.r).toBeGreaterThan(0.7);
    expect(CONFOUNDING_STATS.pooled.slope).toBeGreaterThan(2);

    expect(Math.abs(CONFOUNDING_STATS.steady.slope)).toBeLessThan(0.15);
    expect(Math.abs(CONFOUNDING_STATS.cram.slope)).toBeLessThan(0.15);
    expect(Math.abs(CONFOUNDING_STATS.steady.r)).toBeLessThan(0.15);
    expect(Math.abs(CONFOUNDING_STATS.cram.r)).toBeLessThan(0.15);
    expect(CONFOUNDING_STATS.steady.meanY - CONFOUNDING_STATS.cram.meanY).toBeGreaterThan(15);

    expect(linearRegression([])).toEqual({ slope: 0, intercept: 0, r: 0, meanX: 0, meanY: 0 });
  });

  it("ships non-empty EN and ZH strings for all confounding copy", () => {
    for (const entry of Object.values(CONFOUNDING_COPY)) {
      expect(entry.zh.trim().length).toBeGreaterThan(0);
      expect(entry.en.trim().length).toBeGreaterThan(0);
    }
  });
});
