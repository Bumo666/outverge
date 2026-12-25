import type { Lang, Localized } from "./types";

export const FLAGSHIP_CARD_IDS = {
  museumLabel: "v41-humanities-museum-label",
  transitMap: "v41-design-transit-map",
  confounding: "v4-cross-confounding",
} as const;

export type FlagshipKind = keyof typeof FLAGSHIP_CARD_IDS;

export function flagshipKindForCard(cardId: string): FlagshipKind | null {
  if (cardId === FLAGSHIP_CARD_IDS.museumLabel) return "museumLabel";
  if (cardId === FLAGSHIP_CARD_IDS.transitMap) return "transitMap";
  if (cardId === FLAGSHIP_CARD_IDS.confounding) return "confounding";
  return null;
}

/* ============================================================================
 * 1. Museum Interpretation (v41-humanities-museum-label)
 * ========================================================================== */

export type MuseumLabelChoice = "A" | "B";

export type MuseumState = {
  selected: MuseumLabelChoice;
  highlightRevealed: boolean;
  revealed: boolean;
  exerciseOpen: boolean;
  draft: string;
};

export function initialMuseumState(): MuseumState {
  return {
    selected: "A",
    highlightRevealed: false,
    revealed: false,
    exerciseOpen: false,
    draft: "",
  };
}

export function selectMuseumLabel(state: MuseumState, choice: MuseumLabelChoice): MuseumState {
  if (choice === state.selected) return state;
  return {
    ...state,
    selected: choice,
    highlightRevealed: false,
  };
}

export function toggleMuseumHighlight(state: MuseumState): MuseumState {
  if (state.selected !== "B") return state;
  const nextHighlight = !state.highlightRevealed;
  return {
    ...state,
    highlightRevealed: nextHighlight,
    revealed: state.revealed || nextHighlight,
  };
}

export function toggleMuseumExercise(state: MuseumState): MuseumState {
  return {
    ...state,
    exerciseOpen: !state.exerciseOpen,
  };
}

export function updateMuseumDraft(state: MuseumState, draft: string): MuseumState {
  return {
    ...state,
    draft,
  };
}

export type DraftEvaluation = {
  count: number;
  limit: number;
  hasText: boolean;
  withinLimit: boolean;
  status: "empty" | "concise" | "long";
};

export function evaluateMuseumDraft(draft: string, lang: Lang): DraftEvaluation {
  const trimmed = draft.trim();
  const limit = lang === "zh" ? 45 : 30;
  if (!trimmed) {
    return { count: 0, limit, hasText: false, withinLimit: true, status: "empty" };
  }
  const count =
    lang === "zh"
      ? Array.from(trimmed.replace(/\s+/g, "")).length
      : trimmed.split(/\s+/).filter(Boolean).length;
  const withinLimit = count <= limit;
  return {
    count,
    limit,
    hasText: true,
    withinLimit,
    status: withinLimit ? "concise" : "long",
  };
}

export const MUSEUM_COPY = {
  kicker: {
    zh: "60 秒互动体验 · 示意展品",
    en: "60-second try · Sample artifact",
  },
  artifactNote: {
    zh: "示意展品：老式城市公交车票（非真实馆藏）",
    en: "Sample artifact: vintage municipal bus ticket (illustrative, not a museum holding)",
  },
  prompt: {
    zh: "假设你在展柜前站着。先读展签 A，再切到展签 B，留意你的视线去了哪里。",
    en: "Imagine standing in front of a display case. Read Label A, then switch to Label B and notice where your eyes go.",
  },
  groupAria: {
    zh: "对比两种展签写法",
    en: "Compare two museum label styles",
  },
  tabA: {
    zh: "展签 A · 课本式",
    en: "Label A · Textbook",
  },
  tabB: {
    zh: "展签 B · 展签式",
    en: "Label B · Gallery",
  },
  labelA: {
    zh: "这是一张经核验的城市公交车票，体现了近代城市公共交通系统中的标准化票务管理制度。",
    en: "This is a validated municipal bus ticket from an urban transit network, exemplifying standardized fare-collection procedures.",
  },
  labelB: {
    zh: "看左边边缘那个小小的圆孔。售票员在车上随手打下这个洞，任何人扫一眼就知道：这一程已经坐过了。",
    en: "Look at the small round hole near the left edge. The conductor punched it on board so anyone could tell at a glance the ride had already been used.",
  },
  tapBHint: {
    zh: "切换到「展签 B」，对比一下区别 →",
    en: "Switch to Label B to feel the difference →",
  },
  calloutTag: {
    zh: "检票圆孔",
    en: "Punch hole",
  },
  highlightQuestion: {
    zh: "读完第二句话，你有没有忍不住回头看一眼车票？",
    en: "After the second sentence, did your eyes jump back to the ticket?",
  },
  highlightShowBtn: {
    zh: "揭晓高亮",
    en: "Highlight the punch hole",
  },
  highlightHideBtn: {
    zh: "隐藏高亮",
    en: "Hide the highlight",
  },
  revealTitle: {
    zh: "为什么第二句容易把目光拉回车票？",
    en: "Why does the second sentence pull you back to the ticket?",
  },
  revealBody: {
    zh: "展签 A 停留在抽象分类里（“经核验”“票务管理制度”），没有给出车票上可供核对的具体线索；展签 B 先指出一处肉眼可见的痕迹（左边的圆孔），再写出“谁在做什么”（售票员打孔），把注意力重新引向展品本身。这门手艺叫做「博物馆展览阐释」（Museum Interpretation）。",
    en: "Label A stays in abstract categories (“validated”, “fare-collection procedures”), giving the eye nothing specific on the ticket to check. Label B anchors on one visible trace (the punch hole) and puts a real person in motion (“the conductor punched it”), inviting a viewer to look back at the object itself. That craft has a name: Museum Interpretation.",
  },
  compareBackNote: {
    zh: "切回 A 看看：一旦把“人”和“圆孔”拿掉，车票就退回了背景。",
    en: "Back on Label A: remove the person and the physical trace, and the ticket fades into the background.",
  },
  exerciseToggleOpen: {
    zh: "顺手试写一句（可选 · 30 秒）",
    en: "Try writing a 1-sentence label (optional · 30s)",
  },
  exerciseToggleClose: {
    zh: "收起试写练习",
    en: "Hide writing try",
  },
  exercisePrompt: {
    zh: "挑手边一样东西（水杯、钥匙、台灯……），写一句不超过 45 字的展签，试着说出“谁在做什么”和一个能看见的细节。",
    en: "Pick one object near you (a mug, key, desk lamp) and write a 1-sentence label (≤ 30 words) naming who does what and one visible detail.",
  },
  exercisePlaceholder: {
    zh: "例如：看杯沿这一小块磨掉的漆，每天早八课前它都被攥在手里冲出宿舍。",
    en: "e.g., Notice the worn patch near the handle—a student gripped this mug every morning rushing to an 8 a.m. lecture.",
  },
  exerciseClear: {
    zh: "清空",
    en: "Clear",
  },
  exerciseCount: {
    zh: (count: number, limit: number) => `${count} / ${limit} 字`,
    en: (count: number, limit: number) => `${count} / ${limit} words`,
  },
  exerciseFeedbackConcise: {
    zh: "长度正好适合展柜。默读一遍：陌生人读完这句，视线会立刻落到这件东西的哪个细节上？",
    en: "Good gallery length. Read it once more: which physical detail does it send a stranger's eyes straight to?",
  },
  exerciseFeedbackLong: {
    zh: "站着读稍微长了一点——试着删掉背景说明，只留一句和一处肉眼可见的细节。",
    en: "A little long for someone reading on their feet—try trimming background context down to one sentence and one visible detail.",
  },
} as const;

/* ============================================================================
 * 2. Metro Map Topology (v41-design-transit-map)
 * ========================================================================== */

export type Point = { x: number; y: number };

export type MetroStationId =
  | "west-pier"
  | "old-gate"
  | "central"
  | "market"
  | "east-park"
  | "north-hill"
  | "riverbend"
  | "south-depot"
  | "pine"
  | "harbor";

export type MetroLineId = "line-1" | "line-2" | "line-3";

export type MetroStation = {
  id: MetroStationId;
  name: Localized;
  geo: Point;
  schematic: Point;
  interchange: boolean;
  lines: MetroLineId[];
  labelAnchor: "start" | "middle" | "end";
  geoLabelAnchor?: "start" | "middle" | "end";
  labelDx: number;
  geoLabelDx?: number;
  labelDy: number;
  geoLabelDy: number;
  detail: Localized;
  distanceCompare: Localized;
};

export type MetroLine = {
  id: MetroLineId;
  code: string;
  name: Localized;
  colorVar: string;
  stations: MetroStationId[];
};

export const METRO_VIEWBOX = { width: 320, height: 210 } as const;

// Geographic coordinates use 25 units per kilometre.
export const METRO_STATIONS: readonly MetroStation[] = [
  {
    id: "west-pier",
    name: { zh: "西码头", en: "West Pier" },
    geo: { x: 24, y: 132 },
    schematic: { x: 36, y: 104 },
    interchange: false,
    lines: ["line-1"],
    labelAnchor: "start",
    labelDx: -22,
    geoLabelDx: -18,
    labelDy: -13,
    geoLabelDy: -16,
    detail: {
      zh: "现实里偏向西南，距老城门约 4.8 公里；示意图把它拉平到水平线上，并大幅缩短了这段长度。",
      en: "In reality it sits southwest, ~4.8 km from Old Gate; the schematic levels it flat and compresses the long outer run.",
    },
    distanceCompare: {
      zh: "真实 ~4.8 km → 示意图压缩为较短的一段",
      en: "Real ~4.8 km → shortened on the schematic",
    },
  },
  {
    id: "old-gate",
    name: { zh: "老城门", en: "Old Gate" },
    geo: { x: 142, y: 108 },
    schematic: { x: 114, y: 104 },
    interchange: true,
    lines: ["line-1", "line-3"],
    labelAnchor: "end",
    labelDx: -10,
    geoLabelDx: -44,
    labelDy: 19,
    geoLabelDy: -12,
    detail: {
      zh: "1 号线与 3 号线的换乘站。按真实地理它几乎贴着中心站（约 0.8 公里），示意图把两站刻意拉开，让换乘符号清晰可读。",
      en: "Transfer between Lines 1 & 3. Geographically it nearly touches Central (~0.8 km), so the schematic pulls them apart to make the interchange legible.",
    },
    distanceCompare: {
      zh: "距中心站仅 ~0.8 km → 示意图放大约 3 倍间距",
      en: "Only ~0.8 km from Central → stretched ~3× wider on schematic",
    },
  },
  {
    id: "central",
    name: { zh: "中心站", en: "Central" },
    geo: { x: 162, y: 102 },
    schematic: { x: 174, y: 104 },
    interchange: true,
    lines: ["line-1", "line-2"],
    labelAnchor: "start",
    labelDx: 10,
    geoLabelDx: 9,
    labelDy: -14,
    geoLabelDy: -14,
    detail: {
      zh: "核心枢纽（1 号线 × 2 号线）。地理图里周围四个站挤成一团；示意图牺牲比例尺，把核心区撑开成整齐的直角与 45° 交点。",
      en: "Main hub (Lines 1 × 2). On the geographic map, four downtown stops pile on top of one another; the schematic trades scale for crisp 90°/45° breathing room.",
    },
    distanceCompare: {
      zh: "市中心高密区 → 撑开后一眼看清换乘方向",
      en: "Dense core → expanded so transfers read at a glance",
    },
  },
  {
    id: "market",
    name: { zh: "集市口", en: "Market" },
    geo: { x: 184, y: 107 },
    schematic: { x: 230, y: 104 },
    interchange: false,
    lines: ["line-1"],
    labelAnchor: "middle",
    geoLabelAnchor: "start",
    labelDx: 0,
    geoLabelDx: 7,
    labelDy: 19,
    geoLabelDy: 16,
    detail: {
      zh: "离中心站不到 1 公里；但在示意图上，它与东园（约 4.6 公里）看起来几乎一样远。",
      en: "Less than 1 km from Central, yet on the schematic it looks just as far as East Park (~4.6 km away).",
    },
    distanceCompare: {
      zh: "到中心站 ~0.9 km，到东园 ~4.6 km → 图上等距",
      en: "~0.9 km to Central vs ~4.6 km to East Park → equal gaps on map",
    },
  },
  {
    id: "east-park",
    name: { zh: "东园", en: "East Park" },
    geo: { x: 296, y: 82 },
    schematic: { x: 286, y: 104 },
    interchange: false,
    lines: ["line-1"],
    labelAnchor: "end",
    labelDx: 14,
    geoLabelDx: 12,
    labelDy: -13,
    geoLabelDy: -13,
    detail: {
      zh: "郊区终点站。示意图把它向内收拢并抹平折角，所以整张图不用无限放大就能装下全市线路。",
      en: "Suburban terminus. Pulling outer branches inward and flattening bends lets the whole city network fit cleanly on one small screen.",
    },
    distanceCompare: {
      zh: "真实偏东北 ~4.6 km → 拉直并收进画面边缘",
      en: "Real NE run ~4.6 km → straightened and tucked inside frame",
    },
  },
  {
    id: "north-hill",
    name: { zh: "北山", en: "North Hill" },
    geo: { x: 150, y: 26 },
    schematic: { x: 174, y: 34 },
    interchange: false,
    lines: ["line-2"],
    labelAnchor: "end",
    labelDx: -10,
    labelDy: 4,
    geoLabelDy: 4,
    detail: {
      zh: "真实线路略偏西北，示意图直接对齐成垂直 90° 线——乘客坐车时只在乎“往北坐一站到中心站”，不在乎偏了几度。",
      en: "Slightly northwest in reality, snapped to a pure 90° vertical—riders care that it is one stop north of Central, not its compass bearing.",
    },
    distanceCompare: {
      zh: "偏斜 9° → 归整为标准 90° 竖线",
      en: "Skewed 9° → snapped to a clean 90° vertical",
    },
  },
  {
    id: "riverbend",
    name: { zh: "河湾", en: "Riverbend" },
    geo: { x: 154, y: 121 },
    schematic: { x: 144, y: 134 },
    interchange: true,
    lines: ["line-2", "line-3"],
    labelAnchor: "end",
    labelDx: -12,
    geoLabelDx: -14,
    labelDy: 10,
    geoLabelDy: 18,
    detail: {
      zh: "2 号线与 3 号线交汇处。示意图里两条线以整洁的 45° 汇合，让“坐几站、在哪换乘”一目了然。",
      en: "Where Lines 2 & 3 meet. Both tracks enter at clean 45° diagonals so stop count and transfer direction are unmistakable.",
    },
    distanceCompare: {
      zh: "市中心紧凑三角 → 展开为清晰的 45° 换乘点",
      en: "Tight downtown knot → unfolded into a crisp 45° interchange",
    },
  },
  {
    id: "south-depot",
    name: { zh: "南站", en: "South Depot" },
    geo: { x: 122, y: 190 },
    schematic: { x: 144, y: 182 },
    interchange: false,
    lines: ["line-2"],
    labelAnchor: "start",
    labelDx: 10,
    labelDy: 4,
    geoLabelDy: 4,
    detail: {
      zh: "距离河湾约 3.0 公里，示意图中缩短并拉直，节省垂直空间，同时也提醒我们：看示意图别靠长度估算乘车时间。",
      en: "About 3.0 km south of Riverbend; straightened and shortened on the diagram—which saves space, but means line length no longer predicts travel time.",
    },
    distanceCompare: {
      zh: "真实 ~3.0 km → 垂直对齐，不能当比例尺用",
      en: "Real ~3.0 km → aligned vertically, not to scale",
    },
  },
  {
    id: "pine",
    name: { zh: "松林", en: "Pine" },
    geo: { x: 48, y: 38 },
    schematic: { x: 64, y: 54 },
    interchange: false,
    lines: ["line-3"],
    labelAnchor: "end",
    labelDx: -9,
    labelDy: 4,
    geoLabelDy: 4,
    detail: {
      zh: "3 号线西北起点。角度从不规则斜线规整到严格 45°，扫一眼就能顺着斜线找到老城门和河湾。",
      en: "Line 3's northwest start. Snapping the irregular bend to an exact 45° lets your eye track straight through Old Gate to Riverbend.",
    },
    distanceCompare: {
      zh: "不规则斜角 → 归整为严格 45° 对角线",
      en: "Irregular slant → snapped to an exact 45° diagonal",
    },
  },
  {
    id: "harbor",
    name: { zh: "港湾", en: "Harbor" },
    geo: { x: 278, y: 174 },
    schematic: { x: 252, y: 134 },
    interchange: false,
    lines: ["line-3"],
    labelAnchor: "start",
    geoLabelAnchor: "middle",
    labelDx: 9,
    geoLabelDx: 0,
    labelDy: 4,
    geoLabelDy: 19,
    detail: {
      zh: "现实中在河湾东南约 5.4 公里；示意图把这段拉成水平 0° 线并向上收拢，避免边缘留出大片空白。",
      en: "Roughly 5.4 km southeast of Riverbend in real space; flattened to a 0° horizontal so the diagram stays balanced without dead margins.",
    },
    distanceCompare: {
      zh: "真实 ~5.4 km 东南向 → 水平收拢",
      en: "Real ~5.4 km SE → flattened horizontally",
    },
  },
];

export const METRO_LINES: readonly MetroLine[] = [
  {
    id: "line-1",
    code: "L1",
    name: { zh: "1 号线", en: "Line 1" },
    colorVar: "var(--accent)",
    stations: ["west-pier", "old-gate", "central", "market", "east-park"],
  },
  {
    id: "line-2",
    code: "L2",
    name: { zh: "2 号线", en: "Line 2" },
    colorVar: "var(--fx-orange)",
    stations: ["north-hill", "central", "riverbend", "south-depot"],
  },
  {
    id: "line-3",
    code: "L3",
    name: { zh: "3 号线", en: "Line 3" },
    colorVar: "var(--fx-green)",
    stations: ["pine", "old-gate", "riverbend", "harbor"],
  },
];

export const METRO_RIVER_GEO: readonly Point[] = [
  { x: 10, y: 164 },
  { x: 76, y: 160 },
  { x: 148, y: 154 },
  { x: 218, y: 154 },
  { x: 310, y: 138 },
];

export const METRO_RIVER_SCHEMATIC: readonly Point[] = [
  { x: 10, y: 158 },
  { x: 96, y: 158 },
  { x: 122, y: 158 },
  { x: 244, y: 158 },
  { x: 310, y: 158 },
];

export type MetroState = {
  morph: number; // 0 = true geographic, 100 = schematic 45/90
  selectedStation: MetroStationId;
};

export function initialMetroState(): MetroState {
  return {
    morph: 0,
    selectedStation: "old-gate",
  };
}

export function clampMorph(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function setMetroMorph(state: MetroState, morph: number): MetroState {
  return {
    ...state,
    morph: clampMorph(morph),
  };
}

export function selectMetroStation(state: MetroState, stationId: MetroStationId): MetroState {
  return {
    ...state,
    selectedStation: stationId,
  };
}

export function getMetroStation(id: MetroStationId): MetroStation {
  return METRO_STATIONS.find((station) => station.id === id) ?? METRO_STATIONS[0];
}

export function interpolatePoint(a: Point, b: Point, ratio: number): Point {
  const t = Math.max(0, Math.min(1, ratio));
  return {
    x: Number((a.x + (b.x - a.x) * t).toFixed(2)),
    y: Number((a.y + (b.y - a.y) * t).toFixed(2)),
  };
}

export function stationPosition(station: MetroStation, morph: number): Point {
  return interpolatePoint(station.geo, station.schematic, clampMorph(morph) / 100);
}

export function metroLinePolyline(line: MetroLine, morph: number): string {
  return line.stations
    .map((id) => {
      const pt = stationPosition(getMetroStation(id), morph);
      return `${pt.x},${pt.y}`;
    })
    .join(" ");
}

export function metroRiverPath(morph: number): string {
  const ratio = clampMorph(morph) / 100;
  const pts = METRO_RIVER_GEO.map((pt, idx) => interpolatePoint(pt, METRO_RIVER_SCHEMATIC[idx], ratio));
  return pts.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ");
}

export function segmentAngleDegrees(a: Point, b: Point): number {
  const rad = Math.atan2(Math.abs(b.y - a.y), Math.abs(b.x - a.x));
  return Number(((rad * 180) / Math.PI).toFixed(2));
}

export const METRO_COPY = {
  kicker: {
    zh: "60 秒互动体验 · 示意 3 线地铁网",
    en: "60-second try · Illustrative 3-line network",
  },
  prompt: {
    zh: "拖动滑块或点击按钮，把真实地理位置“扭曲”成 45°/90° 拓扑示意图，再点任意站点看代价是什么。",
    en: "Drag the slider or flip the toggle to morph real geography into a 45°/90° schematic, then tap any station to see the trade-off.",
  },
  geoBtn: {
    zh: "真实地理",
    en: "Real geography",
  },
  schematicBtn: {
    zh: "拓扑示意图 45°/90°",
    en: "Schematic 45°/90°",
  },
  sliderLabel: {
    zh: "变形程度",
    en: "Morph to schematic",
  },
  scaleReal: {
    zh: "≈ 2 km（按比例）",
    en: "≈ 2 km (to scale)",
  },
  scaleDistorted: {
    zh: "非真实比例",
    en: "Not to scale",
  },
  riverLabel: {
    zh: "河道",
    en: "River",
  },
  statusGeo: {
    zh: "地理视图：真实距离准确，但市中心 4 个站点挤在一起，换乘很难一眼看清。",
    en: "Geographic view: distances are honest, yet 4 downtown stops crowd into a tight knot.",
  },
  statusMid: {
    zh: "正在变形：中心区被撑开，郊区被向内收拢，角度逐步贴齐 45° 与 90°。",
    en: "Morphing: the dense core expands while outer branches pull inward toward 45° and 90° angles.",
  },
  statusSchematic: {
    zh: "拓扑示意图：所有线路只用 0°/45°/90°，换乘一眼看懂——代价是图上距离不再等于真实路程。",
    en: "Schematic view: every track locks to 0°/45°/90° so transfers pop immediately—at the cost of real distance scale.",
  },
  geoPrompt: {
    zh: "如果你要步行去下一站，你会相信这张地图吗？",
    en: "If you were walking to the next stop, would you trust this map?",
  },
  schematicContrast: {
    zh: "示意图中，「中心站—集市口」与「集市口—东园」看起来一样长，但地理图上的距离分别是约 0.9 km 和 4.6 km，相差约 5 倍。",
    en: "On the schematic, Central–Market and Market–East Park look equally long; the illustrative real distances are about 0.9 km and 4.6 km—about 5 times as far.",
  },
  stationPickerLabel: {
    zh: "点选站点查看变形细节",
    en: "Inspect a station",
  },
  interchangeBadge: {
    zh: "换乘站",
    en: "Transfer",
  },
} as const;

/* ============================================================================
 * 3. Confounding Variables (v4-cross-confounding)
 * ========================================================================== */

export type ConfoundingGroup = "steady" | "cram";
export type ConfoundingGuess = "causal" | "hidden" | "unsure";
export type ConfoundingViewMode = "pooled" | "split";

export type StudentPoint = {
  id: string;
  visits: number; // average monthly library visits (illustrative)
  score: number; // final exam score (illustrative)
  group: ConfoundingGroup;
};

/**
 * Clearly illustrative fictional dataset (24 sample points) matching card
 * v4-cross-confounding ("library visits vs. exam grades").
 * Pooled trend slopes steeply upward (r > 0.72), while within each study-habit
 * group the slope is essentially flat (~0), making the confounding effect
 * visible the instant the hidden 3rd variable is revealed.
 */
export const CONFOUNDING_POINTS: readonly StudentPoint[] = [
  // Group A: Exam-week cramming only (mean visits = 4.0, mean score = 67.0, slope ≈ 0.0)
  { id: "c1", visits: 1.2, score: 67, group: "cram" },
  { id: "c2", visits: 1.8, score: 69, group: "cram" },
  { id: "c3", visits: 2.3, score: 65, group: "cram" },
  { id: "c4", visits: 2.8, score: 68, group: "cram" },
  { id: "c5", visits: 3.3, score: 64, group: "cram" },
  { id: "c6", visits: 3.8, score: 67, group: "cram" },
  { id: "c7", visits: 4.2, score: 70, group: "cram" },
  { id: "c8", visits: 4.7, score: 65, group: "cram" },
  { id: "c9", visits: 5.2, score: 68, group: "cram" },
  { id: "c10", visits: 5.7, score: 66, group: "cram" },
  { id: "c11", visits: 6.2, score: 69, group: "cram" },
  { id: "c12", visits: 6.8, score: 66, group: "cram" },
  // Group B: Steady weekly review plan (mean visits = 8.0, mean score = 85.5, slope ≈ 0.0)
  { id: "s1", visits: 5.2, score: 86, group: "steady" },
  { id: "s2", visits: 5.8, score: 83, group: "steady" },
  { id: "s3", visits: 6.3, score: 88, group: "steady" },
  { id: "s4", visits: 6.8, score: 84, group: "steady" },
  { id: "s5", visits: 7.3, score: 87, group: "steady" },
  { id: "s6", visits: 7.8, score: 85, group: "steady" },
  { id: "s7", visits: 8.2, score: 85, group: "steady" },
  { id: "s8", visits: 8.7, score: 86, group: "steady" },
  { id: "s9", visits: 9.2, score: 85, group: "steady" },
  { id: "s10", visits: 9.7, score: 87, group: "steady" },
  { id: "s11", visits: 10.2, score: 84, group: "steady" },
  { id: "s12", visits: 10.8, score: 86, group: "steady" },
];

export type RegressionResult = {
  slope: number;
  intercept: number;
  r: number;
  meanX: number;
  meanY: number;
};

export function linearRegression(points: readonly { x: number; y: number }[]): RegressionResult {
  const n = points.length;
  if (n === 0) return { slope: 0, intercept: 0, r: 0, meanX: 0, meanY: 0 };
  const meanX = points.reduce((sum, p) => sum + p.x, 0) / n;
  const meanY = points.reduce((sum, p) => sum + p.y, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const slope = denX === 0 ? 0 : num / denX;
  const intercept = meanY - slope * meanX;
  const r = denX === 0 || denY === 0 ? 0 : num / Math.sqrt(denX * denY);
  return { slope, intercept, r, meanX, meanY };
}

export const CONFOUNDING_STATS = {
  pooled: linearRegression(CONFOUNDING_POINTS.map((p) => ({ x: p.visits, y: p.score }))),
  steady: linearRegression(
    CONFOUNDING_POINTS.filter((p) => p.group === "steady").map((p) => ({ x: p.visits, y: p.score })),
  ),
  cram: linearRegression(
    CONFOUNDING_POINTS.filter((p) => p.group === "cram").map((p) => ({ x: p.visits, y: p.score })),
  ),
} as const;

export type ConfoundingState = {
  guess: ConfoundingGuess | null;
  revealed: boolean;
  viewMode: ConfoundingViewMode;
};

export function initialConfoundingState(): ConfoundingState {
  return {
    guess: null,
    revealed: false,
    viewMode: "pooled",
  };
}

export function chooseConfoundingGuess(state: ConfoundingState, guess: ConfoundingGuess): ConfoundingState {
  return {
    ...state,
    guess,
    revealed: true,
    viewMode: "split",
  };
}

export function setConfoundingViewMode(state: ConfoundingState, viewMode: ConfoundingViewMode): ConfoundingState {
  if (!state.revealed) return state;
  return {
    ...state,
    viewMode,
  };
}

export function resetConfoundingState(): ConfoundingState {
  return initialConfoundingState();
}

export const CONFOUNDING_COPY = {
  kicker: {
    zh: "60 秒互动体验 · 虚构示意样本（n = 24）",
    en: "60-second try · Fictional sample data (n = 24)",
  },
  prompt: {
    zh: "下图里，月均去图书馆越多的同学，期末分数越高。先凭直觉猜一下，再揭开藏在背后的第三个变量。",
    en: "In this illustrative sample, students who average more library visits per month score higher. Make a quick guess first, then reveal the hidden third variable.",
  },
  xAxis: {
    zh: "月均去图书馆次数",
    en: "Avg. library visits / month",
  },
  yAxis: {
    zh: "期末成绩",
    en: "Final score",
  },
  pooledLegend: {
    zh: "全部 24 位虚拟学生（未分组）",
    en: "All 24 fictional students (unsplit)",
  },
  steadyLegend: {
    zh: "每周稳步复习（● 均分 ~85.5）",
    en: "Steady weekly review (● avg ~85.5)",
  },
  cramLegend: {
    zh: "主要靠考前突击（◆ 均分 ~67.0）",
    en: "Exam-week cramming (◆ avg ~67.0)",
  },
  guessHeading: {
    zh: "先猜一猜：这张图能证明“多去图书馆就会提分”吗？",
    en: "Guess first: does this chart prove sitting in the library raises scores?",
  },
  guessCausal: {
    zh: "能——点明显往右上走，去得越多分数越高",
    en: "Yes—the upward slope is clear: more visits, higher score",
  },
  guessHidden: {
    zh: "不能——可能有第三个因素同时推高了两者",
    en: "No—a hidden third factor may be driving both",
  },
  guessUnsure: {
    zh: "拿不准——直接揭开隐藏变量看看",
    en: "Not sure—reveal the hidden variable",
  },
  viewPooledBtn: {
    zh: "合并观察",
    en: "Combined view",
  },
  viewSplitBtn: {
    zh: "按复习习惯分组",
    en: "Split by study habit",
  },
  resetBtn: {
    zh: "重猜一次",
    en: "Guess again",
  },
  revealReplyCausal: {
    zh: "这正是混杂变量最容易引发因果误判的地方：合并后的相关性在这份样本里确实存在，但按「平时复习习惯」拆开后，两条组内趋势线就变平了。",
    en: "That's the classic confounding trap: the combined correlation is real in this sample, yet once split by study habit, both within-group trend lines flatten out.",
  },
  revealReplyHidden: {
    zh: "眼光很准！按「平时复习习惯」拆开后，两条组内趋势线几乎是平的——合并后的上升斜率来自把两组混在了一起。",
    en: "Spot on! Once split by study habit, both within-group trend lines go nearly flat—the combined upward slope came from mixing two different groups.",
  },
  revealReplyUnsure: {
    zh: "好问题——看看拆开后的图：在考前突击组里，月均 1.2 次（67 分）和 6.8 次（66 分）几乎没差；在稳步复习组里，5.2 次和 10.8 次都是 86 分。",
    en: "Good instinct to pause—look at the split chart: within the cramming group, monthly averages of 1.2 visits (67) and 6.8 visits (66) score nearly the same; within the steady-review group, 5.2 and 10.8 visits both score 86.",
  },
  revealExplanation: {
    zh: "平时稳步复习的同学（●），本身月均去图书馆更多，也更容易拿高分；靠考前突击的同学（◆），去得少、分数也偏低。注意看两组都出现的月均 5.2 次：考前突击的同学是 68 分，稳步复习的同学是 86 分，相差 18 分。这就是「混杂变量」（Confounding Variable）。",
    en: "Students with a steady weekly review habit (●) both average more monthly library visits and earn higher grades; students who cram at the end (◆) visit less and score lower. Look at the monthly average of 5.2 visits, which appears in both groups: the cramming student scored 68 and the steady-review student scored 86, an 18-point gap. That third driver is a Confounding Variable.",
  },
  revealCaveat: {
    zh: "这组数据不能证明多去图书馆一定会提分，同样也不能证明去图书馆没有帮助。我们还需要更好的研究设计来回答这个问题。",
    en: "This dataset cannot prove that more library visits raise grades—nor can it prove that library visits do not help. Answering that requires a stronger study design.",
  },
  pooledMetricLabel: {
    zh: "合并趋势",
    en: "Combined trend",
  },
  withinMetricLabel: {
    zh: "拆分后组内趋势",
    en: "Within each group",
  },
  triangleConfounder: {
    zh: "混杂变量：复习习惯",
    en: "Confounder: Study habit",
  },
  triangleExposure: {
    zh: "去图书馆次数",
    en: "Library visits",
  },
  triangleOutcome: {
    zh: "期末成绩",
    en: "Final score",
  },
  triangleNote: {
    zh: "对应牛津 Catalog of Bias 的三角图：第三因素同时指向左侧行为与右侧结果。",
    en: "Matches Oxford's Catalogue of Bias triangle: one hidden factor drives both exposure and outcome.",
  },
} as const;
