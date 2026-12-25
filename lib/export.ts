import { notesPlainText } from "./notes";
import type { Card, Lang, UserState } from "./types";

export type ExportOptions = {
  includeNotes: boolean;
  includeTried: boolean;
  includeRevisit: boolean;
};

export function buildMarkdownExport(
  state: UserState,
  cards: Card[],
  lang: Lang,
  options: ExportOptions,
  exportedAt = new Date().toISOString(),
): string {
  const byId = new Map(cards.map((card) => [card.card_id, card]));
  const lines = [
    lang === "zh" ? "# Outverge 本地记录导出" : "# Outverge local records export",
    "",
    lang === "zh" ? `导出时间：${exportedAt}` : `Exported at: ${exportedAt}`,
    lang === "zh" ? "这些内容只来自你这台设备上的本地存储。" : "This file comes only from local storage on this device.",
    "",
  ];

  if (options.includeNotes) {
    const notes = notesPlainText(state.notes);
    lines.push(lang === "zh" ? "## 私人笔记" : "## Private notes", "", notes || (lang === "zh" ? "（空）" : "(empty)"), "");
  }

  if (options.includeTried) {
    lines.push(lang === "zh" ? "## 我试过了（自我报告）" : "## Logged as tried (self-report)", "");
    const ids = Object.keys(state.practice);
    if (!ids.length) lines.push(lang === "zh" ? "（无）" : "(none)");
    ids.forEach((id) => {
      const card = byId.get(id);
      lines.push(`- ${card ? card.question[lang] : id} · ${state.practice[id]?.at ?? ""}`);
    });
    lines.push("");
  }

  if (options.includeRevisit) {
    lines.push(lang === "zh" ? "## 我想再看看（纯粹好奇书签）" : "## Save to revisit (pure curiosity)", "");
    const ids = Object.keys(state.revisit);
    if (!ids.length) lines.push(lang === "zh" ? "（无）" : "(none)");
    ids.forEach((id) => {
      const card = byId.get(id);
      lines.push(`- ${card ? card.question[lang] : id} · ${state.revisit[id]?.at ?? ""}`);
    });
    lines.push("");
  }

  return lines.join("\n");
}

export function buildJsonExport(
  state: UserState,
  cards: Card[],
  lang: Lang,
  options: ExportOptions,
  exportedAt = new Date().toISOString(),
): string {
  const byId = new Map(cards.map((card) => [card.card_id, card]));
  const payload: Record<string, unknown> = {
    product: "Outverge",
    version: "v4.1.1-candidate",
    exportedAt,
    lang,
    storage: "local-first",
  };
  if (options.includeNotes) payload.privateNotes = state.notes;
  if (options.includeTried) {
    payload.tried = Object.entries(state.practice).map(([cardId, meta]) => ({
      cardId,
      question: byId.get(cardId)?.question[lang] ?? cardId,
      at: meta.at,
    }));
  }
  if (options.includeRevisit) {
    payload.revisit = Object.entries(state.revisit).map(([cardId, meta]) => ({
      cardId,
      question: byId.get(cardId)?.question[lang] ?? cardId,
      at: meta.at,
    }));
  }
  for (const key of state.archivedLegacy) {
    const tried = key.startsWith("practice:");
    if (tried ? !options.includeTried : !options.includeRevisit) continue;
    const entries = payload[tried ? "tried" : "revisit"] as unknown[];
    entries.push({ cardId: key.slice(key.indexOf(":") + 1), at: state.archivedTimes[key]?.at, archived: true });
  }
  return JSON.stringify(payload, null, 2);
}

export function downloadText(filename: string, text: string, mime: string) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
