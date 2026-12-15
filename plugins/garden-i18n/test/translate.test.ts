import { describe, expect, it } from "vitest";
import { formatDate, translateString } from "../src/lang/translate";

describe("translateString", () => {
  it("translates a known label", () => {
    const ar = translateString("Search", "ar");
    expect(ar).not.toBe("Search");
    expect(ar.length).toBeGreaterThan(0);
  });
  it("keeps surrounding whitespace", () => {
    expect(translateString("  Table of Contents\n", "ar")).toBe("  فهرس المحتويات\n");
  });
  it("fills templates", () => {
    expect(translateString("5 min read", "ar")).toBe("5 دقائق للقراءة");
    expect(translateString("3 items under this folder.", "ar")).toBe("يوجد 3 عناصر تحت هذا المجلد.");
  });
  it("translates the site title", () => {
    expect(translateString("Mohamed's Digital Garden", "ar")).toBe("حديقة محمد الرقمية");
  });
  it("leaves unknown text alone", () => {
    expect(translateString("Mohamed Walid", "ar")).toBe("Mohamed Walid");
  });
  it("english is identity", () => {
    expect(translateString("Search", "en")).toBe("Search");
  });
});

describe("formatDate", () => {
  it("formats arabic with latin digits", () => {
    const s = formatDate("2026-12-15T00:00:00.000Z", "ar");
    expect(s).toMatch(/2026/);
    expect(s).not.toMatch(/Dec/);
  });
  it("uses the UTC date, like the build", () => {
    const tz = process.env.TZ;
    process.env.TZ = "America/Los_Angeles";
    try {
      expect(formatDate("2026-03-10T00:00:00.000Z", "en")).toBe("Mar 10, 2026");
    } finally {
      process.env.TZ = tz;
    }
  });
  it("formats english", () => {
    expect(formatDate("2026-12-15T12:00:00.000Z", "en")).toBe("Dec 15, 2026");
  });
});

describe("graph strings", () => {
  it("translates the graph error and global graph label", () => {
    expect(translateString("Global Graph", "ar")).toBe("التمثيل الكامل")
    expect(translateString("Graph could not load. Check your network connection.", "ar")).toBe(
      "تعذّر تحميل التمثيل. تحقّق من اتصالك بالشبكة.",
    )
  })
})
