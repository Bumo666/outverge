import { letterParagraphs } from "./letter";
import type { Lang } from "./types";

export type LetterBlockType = "dek" | "heading" | "paragraph" | "date" | "signature";
export type LetterBlock = { type: LetterBlockType; text: string };

/** Standalone section lines that already exist in the letter, matched by exact text. */
export const LETTER_HEADINGS: Record<Lang, readonly string[]> = {
  zh: [
    "我曾经想帮人把一句话问得更好",
    "那些我们不知道自己不知道的事情",
    "每天只给你一个有趣的切入点",
    "一个跳出信息茧房的窗口",
    "有一天，你也可以把自己的路留下来",
    "关于开源，关于属于你自己的东西",
    "写在最后",
  ],
  en: [
    "I once wanted to help people ask better questions",
    "The things we don't know we don't know",
    "Just one intriguing doorway each day",
    "A window out of the echo chamber",
    "One day, you can leave your own path behind too",
    "On open source, and on what belongs to you",
    "A final note",
  ],
};

function blockType(lang: Lang, text: string, index: number, total: number): LetterBlockType {
  if (index === 0) return "dek";
  if (LETTER_HEADINGS[lang].includes(text)) return "heading";
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(text)) return "date";
  if (index === total - 1) return "signature";
  return "paragraph";
}

/** Labels each letter paragraph with its role. The text itself is never changed. */
export function letterBlocks(lang: Lang): LetterBlock[] {
  return letterParagraphs(lang).map((text, index, all) => ({ type: blockType(lang, text, index, all.length), text }));
}
