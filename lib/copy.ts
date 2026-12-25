import type { Card, Lang, Region, TeachingPath } from "./types";

export function publicCardCopy(card: Card, lang: Lang, region: Region): string {
  const lines = [
    card.question[lang],
    "",
    card.why_worth_looking[lang],
    "",
    lang === "zh" ? "可以先搜：" : "Search terms:",
    ...(card.search_terms?.[lang] ?? []).map((term) => `- ${term}`),
    "",
    lang === "zh" ? "来源：" : "Sources:",
    ...card.sources.map((source) => {
      const look = source.where_to_look_first?.[lang] ?? "";
      const role = source.source_role ? ` · ${source.source_role}` : "";
      return `- ${source.source_name} · ${source.source_language}${role} · ${look}\n  ${source.url}`;
    }),
    "",
    card.caveat[lang],
    "",
    lang === "zh" ? `地区提示：${region}` : `Region note: ${region}`,
  ];
  return lines.join("\n");
}

export function containsPrivateNotes(text: string, notes: string): boolean {
  const trimmed = notes.trim();
  if (!trimmed) return false;
  return text.includes(trimmed);
}

export type PathCopyMode = "two-nights" | "two-evenings-week";

export function activePathSteps(
  path: TeachingPath,
  lang: Lang,
  mode: PathCopyMode,
  skipped: Set<string>,
): string[] {
  const lines: string[] = [path.title[lang], path.status_notice[lang], ""];
  const summary = path.first_screen_summary[lang];
  lines.push(summary.what_tonight, summary.tools, summary.duration, summary.deliverable, summary.how_to_know_right, "");

  if (mode === "two-evenings-week") {
    lines.push(lang === "zh" ? "每周两晚计划（仅当前未跳过步骤）" : "Two nights a week (active steps only)");
  }

  for (const night of path.nights) {
    if (mode === "two-evenings-week") {
      lines.push(lang === "zh" ? `第 ${night.night} 周` : `Week ${night.night}`);
    }
    lines.push(night.title[lang]);
    night.steps[lang].forEach((step, index) => {
      const id = `${path.path_id}-n${night.night}-s${index}`;
      if (mode === "two-evenings-week" && skipped.has(id)) return;
      lines.push(`${index + 1}. ${step}`);
    });
    lines.push("");
  }
  return lines;
}

export function publicPathCopy(
  path: TeachingPath,
  lang: Lang,
  mode: PathCopyMode,
  skipped: Set<string>,
): string {
  return activePathSteps(path, lang, mode, skipped).join("\n").trim();
}

export async function copyWithFallback(
  text: string,
  clipboard?: { writeText(value: string): Promise<void> } | null,
): Promise<"copied" | "fallback"> {
  const api = clipboard === undefined ? (typeof navigator === "undefined" ? null : navigator.clipboard) : clipboard;
  if (!api || typeof api.writeText !== "function") return "fallback";
  try {
    await api.writeText(text);
    return "copied";
  } catch {
    return "fallback";
  }
}
