import { describe, expect, it } from "vitest";
import { LETTER_EN, LETTER_ZH } from "../lib/letter";
import { letterBlocks } from "../lib/letterStructure";

const EXPECTED = {
  zh: {
    original: LETTER_ZH,
    dek: "从 Seize Your Attention 到 Outverge，写给所有在读的朋友们",
    signature: "Adrian Wang 写于圣诞节",
    headings: [
      "我曾经想帮人把一句话问得更好",
      "那些我们不知道自己不知道的事情",
      "每天只给你一个有趣的切入点",
      "一个跳出信息茧房的窗口",
      "有一天，你也可以把自己的路留下来",
      "关于开源，关于属于你自己的东西",
      "写在最后",
    ],
  },
  en: {
    original: LETTER_EN,
    dek: "From Seize Your Attention to Outverge — a letter to everyone still in school",
    signature: "Adrian Wang, written on Christmas",
    headings: [
      "I once wanted to help people ask better questions",
      "The things we don't know we don't know",
      "Just one intriguing doorway each day",
      "A window out of the echo chamber",
      "One day, you can leave your own path behind too",
      "On open source, and on what belongs to you",
      "A final note",
    ],
  },
} as const;

describe.each(["zh", "en"] as const)("letter structure (%s)", (lang) => {
  const blocks = letterBlocks(lang);
  const textsOf = (type: string) => blocks.filter((block) => block.type === type).map((block) => block.text);

  it("finds the 7 section headings in order", () => {
    expect(textsOf("heading")).toEqual(EXPECTED[lang].headings);
  });

  it("labels the dek, date and signature once each, in position", () => {
    expect(textsOf("dek")).toEqual([EXPECTED[lang].dek]);
    expect(textsOf("date")).toEqual(["2026/12/24"]);
    expect(textsOf("signature")).toEqual([EXPECTED[lang].signature]);
    expect(blocks[0].type).toBe("dek");
    expect(blocks.slice(-2).map((block) => block.type)).toEqual(["date", "signature"]);
  });

  it("leaves the letter text unchanged", () => {
    expect(blocks.map((block) => block.text).join("\n\n")).toBe(EXPECTED[lang].original);
  });
});
