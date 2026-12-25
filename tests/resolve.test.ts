import { describe, expect, it } from "vitest";
import { resolveA11y, resolveLang, resolveRegion } from "../lib/resolve";

describe("language and region resolution", () => {
  it("prefers explicit URL lang over saved preference and navigator", () => {
    expect(resolveLang({ urlLang: "zh", savedLang: "en", navigatorLanguage: "en-US" })).toBe("zh");
    expect(resolveLang({ urlLang: "en", savedLang: "zh", navigatorLanguage: "zh-CN" })).toBe("en");
  });

  it("falls back saved > navigator > English", () => {
    expect(resolveLang({ savedLang: "zh", navigatorLanguage: "en-US" })).toBe("zh");
    expect(resolveLang({ navigatorLanguage: "zh-Hans" })).toBe("zh");
    expect(resolveLang({ navigatorLanguage: "fr-FR" })).toBe("en");
    expect(resolveLang({})).toBe("en");
  });

  it("keeps region independent of language, defaulting to global", () => {
    expect(resolveRegion({})).toBe("global");
    expect(resolveRegion({ urlRegion: "china" })).toBe("china");
    expect(resolveRegion({ urlRegion: "cn-campus" })).toBe("china");
    expect(resolveRegion({ savedRegion: "en-non-us" })).toBe("uk");
    expect(resolveRegion({ urlRegion: "global", savedRegion: "china" })).toBe("global");
  });

  it("keeps accessibility independent of language and region", () => {
    expect(resolveA11y({})).toBe("default");
    expect(resolveA11y({ urlA11y: "large-text", savedA11y: "high-contrast" })).toBe("large-text");
    expect(resolveLang({ urlLang: "zh" })).toBe("zh");
    expect(resolveRegion({ urlRegion: "france" })).toBe("france");
  });
});
