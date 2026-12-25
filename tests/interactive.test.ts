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
  toggleMuseumHighlight,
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
  it("keeps the ticket unhighlighted when switching to Label B until the highlight toggle is tapped", () => {
    const s0 = initialMuseumState();
    expect(s0).toEqual({
      selected: "A",
      highlightRevealed: false,
      revealed: false,
      exerciseOpen: false,
      draft: "",
    });

    // Toggling highlight on Label A does nothing
    expect(toggleMuseumHighlight(s0)).toEqual(s0);

    // Switching to Label B changes only the caption text: no highlight, no explanation yet
    const s1 = selectMuseumLabel(s0, "B");
    expect(s1.selected).toBe("B");
    expect(s1.highlightRevealed).toBe(false);
    expect(s1.revealed).toBe(false);

    // Tapping the highlight button reveals both the callout and the explanation
    const s2 = toggleMuseumHighlight(s1);
    expect(s2.selected).toBe("B");
    expect(s2.highlightRevealed).toBe(true);
    expect(s2.revealed).toBe(true);

    // Re-selecting Label B while already active keeps highlight state intact
    expect(selectMuseumLabel(s2, "B")).toEqual(s2);

    // Switching back to Label A always hides the highlight while keeping the explanation unlocked
    const s3 = selectMuseumLabel(s2, "A");
    expect(s3.selected).toBe("A");
    expect(s3.highlightRevealed).toBe(false);
    expect(s3.revealed).toBe(true);

    // Returning to Label B leaves the highlight off until tapped again
    const s4 = selectMuseumLabel(s3, "B");
    expect(s4.selected).toBe("B");
    expect(s4.highlightRevealed).toBe(false);
    expect(s4.revealed).toBe(true);

    // Toggling highlight on and off on Label B works repeatedly
    const s5 = toggleMuseumHighlight(s4);
    expect(s5.highlightRevealed).toBe(true);
    const s6 = toggleMuseumHighlight(s5);
    expect(s6.highlightRevealed).toBe(false);
    expect(s6.revealed).toBe(true);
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
    expect(MUSEUM_COPY.revealBody.en).toContain("Museum Interpretation");
    expect(MUSEUM_COPY.revealBody.zh).toContain("博物馆展览阐释");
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

    // Line 1 Central -> Market and Market -> East Park have identical schematic spans (56 units each)
    const market = getMetroStation("market");
    const eastPark = getMetroStation("east-park");
    expect(market.schematic.x - central.schematic.x).toBe(56);
    expect(eastPark.schematic.x - market.schematic.x).toBe(56);
    expect(METRO_COPY.schematicContrast.en).toContain("0.9 km");
    expect(METRO_COPY.schematicContrast.en).toContain("4.6 km");
    expect(METRO_COPY.schematicContrast.zh).toContain("0.9 km");
    expect(METRO_COPY.schematicContrast.zh).toContain("4.6 km");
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

  it("matches exact data bounds, matched overlap pairs, and scientifically accurate copy", () => {
    const cram = CONFOUNDING_POINTS.filter((p) => p.group === "cram");
    const steady = CONFOUNDING_POINTS.filter((p) => p.group === "steady");

    expect(Math.min(...cram.map((p) => p.visits))).toBe(1.2);
    expect(Math.max(...cram.map((p) => p.visits))).toBe(6.8);
    expect(Math.min(...steady.map((p) => p.visits))).toBe(5.2);
    expect(Math.max(...steady.map((p) => p.visits))).toBe(10.8);
    expect(CONFOUNDING_POINTS.some((p) => p.visits === 6)).toBe(false);

    const c9 = cram.find((p) => p.id === "c9")!;
    const s1 = steady.find((p) => p.id === "s1")!;
    expect(c9.visits).toBe(5.2);
    expect(s1.visits).toBe(5.2);
    expect(s1.score - c9.score).toBe(18);

    const c12 = cram.find((p) => p.id === "c12")!;
    const s4 = steady.find((p) => p.id === "s4")!;
    expect(c12.visits).toBe(6.8);
    expect(s4.visits).toBe(6.8);
    expect(s4.score - c12.score).toBe(18);

    for (const entry of Object.values(CONFOUNDING_COPY)) {
      expect(entry.en).not.toMatch(/\b6\s+visits\b/i);
      expect(entry.zh).not.toMatch(/6\s*次/);
      expect(entry.en).not.toMatch(/\b11\b/);
      expect(entry.zh).not.toContain("11");
      expect(entry.en).not.toMatch(/\billusion\b/i);
      expect(entry.en).not.toMatch(/\bapparent\b/i);
      expect(entry.zh).not.toContain("假象");
    }

    expect(CONFOUNDING_COPY.kicker.en.toLowerCase()).toContain("fictional");
    expect(CONFOUNDING_COPY.kicker.zh).toContain("虚构");
  });

  it("ships non-empty EN and ZH strings for all confounding copy", () => {
    for (const entry of Object.values(CONFOUNDING_COPY)) {
      expect(entry.zh.trim().length).toBeGreaterThan(0);
      expect(entry.en.trim().length).toBeGreaterThan(0);
    }
  });
});
