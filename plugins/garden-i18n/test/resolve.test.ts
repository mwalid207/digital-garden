import { describe, expect, it } from "vitest";
import { readStoredLang, resolveUiLang } from "../src/lang/resolve";

describe("resolveUiLang", () => {
  it("stored wins", () => expect(resolveUiLang("en", ["ar-EG"])).toBe("en"));
  it("arabic browser", () => expect(resolveUiLang(null, ["ar-EG", "en-US"])).toBe("ar"));
  it("first of ar/en wins", () => expect(resolveUiLang(null, ["fr-FR", "en-GB", "ar"])).toBe("en"));
  it("fallback en", () => expect(resolveUiLang(null, ["fr-FR"])).toBe("en"));
  it("invalid stored ignored", () => expect(resolveUiLang("de", ["ar"])).toBe("ar"));
  it("resolveUiLang survives storage errors", () => {
    const blocked = {
      getItem(): string | null {
        throw new Error("blocked");
      },
    };
    expect(readStoredLang(blocked)).toBeNull();
    expect(readStoredLang(undefined)).toBeNull();
  });
});
