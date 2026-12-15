// Checks the built site (run `npx quartz build` first, or `npm run test:site`).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { start } from "../scripts/serve-public.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
let server, browser;

before(async () => {
  server = await start();
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  await server?.close();
});

async function open(path, { locale = "en-US", colorScheme = "light", storage } = {}) {
  const context = await browser.newContext({ locale, colorScheme, deviceScaleFactor: 1 });
  if (storage) await context.addInitScript((s) => Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)), storage);
  const page = await context.newPage();
  await page.goto(server.url + path);
  await page.waitForLoadState("networkidle");
  return { context, page };
}

const MIXED = "/notes/mixed-sample";
const htmlAttrs = (page) => page.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir }));
const paraDir = (page, startsWith) =>
  page.evaluate((s) => {
    const p = [...document.querySelectorAll("article p")].find((el) => el.textContent.trim().startsWith(s));
    return p ? getComputedStyle(p).direction : null;
  }, startsWith);
const explorerTitle = (page) => page.evaluate(() => document.querySelector(".explorer .desktop-explorer h2")?.textContent.trim());

for (const locale of ["en-US", "ar-EG"]) {
  test(`paragraph direction (${locale} UI)`, async () => {
    const { context, page } = await open(MIXED, { locale });
    assert.equal(await paraDir(page, "هذه فقرة"), "rtl");
    assert.equal(await paraDir(page, "This is an English"), "ltr");
    await context.close();
  });
}

test("first strong char wins", async () => {
  const { context, page } = await open(MIXED, { locale: "ar-EG" });
  assert.equal(await paraDir(page, "Quartz"), "ltr");
  await context.close();
});

test("pre stays ltr", async () => {
  const { context, page } = await open(MIXED, { locale: "ar-EG" });
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("article pre")).direction), "ltr");
  await context.close();
});

test("arabic browser gets rtl before scripts finish", async () => {
  const context = await browser.newContext({ locale: "ar-EG" });
  const page = await context.newPage();
  await page.route("**/*.js", async (route) => {
    await new Promise((r) => setTimeout(r, 2000));
    await route.continue();
  });
  await page.goto(server.url + MIXED, { waitUntil: "domcontentloaded" });
  assert.equal(await page.evaluate(() => document.documentElement.dir), "rtl");
  await context.close();
});

test("english browser default", async () => {
  const { context, page } = await open(MIXED, { locale: "en-US" });
  assert.deepEqual(await htmlAttrs(page), { lang: "en", dir: "ltr" });
  await context.close();
});

test("toggle switches and persists", async () => {
  const { context, page } = await open(MIXED, { locale: "en-US" });
  const before = await explorerTitle(page);
  await page.click(".lang-toggle");
  assert.deepEqual(await htmlAttrs(page), { lang: "ar", dir: "rtl" });
  assert.notEqual(await explorerTitle(page), before);
  assert.equal(await page.evaluate(() => localStorage.getItem("ui-lang")), "ar");
  await page.reload();
  await page.waitForLoadState("networkidle");
  assert.equal((await htmlAttrs(page)).dir, "rtl");
  await context.close();
});

test("nav keeps language", async () => {
  const { context, page } = await open(MIXED, { locale: "en-US", storage: { "ui-lang": "ar" } });
  await page.click('article a[href$="english-sample"]');
  await page.waitForFunction(() => location.pathname.endsWith("english-sample"));
  await page.waitForTimeout(300);
  assert.equal((await htmlAttrs(page)).dir, "rtl");
  assert.equal(await page.evaluate(() => document.querySelector(".search-button p")?.textContent.trim()), "بحث");
  await page.click(".lang-toggle");
  assert.equal((await htmlAttrs(page)).dir, "ltr");
  await context.close();
});

test("search ui translated", async () => {
  const { context, page } = await open(MIXED, { storage: { "ui-lang": "ar" } });
  await page.click(".search-button");
  const placeholder = await page.getAttribute(".search-bar", "placeholder");
  assert.match(placeholder, /[؀-ۿ]/);
  await page.fill(".search-bar", "zzzzqqq");
  await page.waitForTimeout(500);
  const text = await page.evaluate(() => document.querySelector(".search-container").innerText);
  assert.doesNotMatch(text, /No results|result/i);
  await context.close();
});

for (const [colorScheme, check] of [
  ["dark", (l) => l < 0.1],
  ["light", (l) => l > 0.9],
]) {
  test(`theme follows device (${colorScheme})`, async () => {
    const { context, page } = await open(MIXED, { colorScheme });
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute("saved-theme")), colorScheme);
    const lum = await page.evaluate(() => {
      const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number);
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    });
    assert.ok(check(lum), `luminance ${lum}`);
    await context.close();
  });
}

test("note content untouched", async () => {
  const read = async (storage) => {
    const { context, page } = await open(MIXED, { storage });
    const t = await page.evaluate(() => document.querySelector("article").innerText);
    await context.close();
    return t;
  };
  assert.equal(await read({ "ui-lang": "ar" }), await read({ "ui-lang": "en" }));
});

test("blocked storage still works", async () => {
  const context = await browser.newContext({ locale: "ar-EG" });
  await context.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get() {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
    });
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(server.url + MIXED);
  await page.waitForLoadState("networkidle");
  assert.deepEqual(await htmlAttrs(page), { lang: "ar", dir: "rtl" });
  await page.click(".lang-toggle");
  assert.equal((await htmlAttrs(page)).dir, "ltr");
  assert.equal(await page.evaluate(() => typeof window.spaNavigate), "function");
  assert.deepEqual(errors, []);
  await context.close();
});

test("folder page listing translated, titles untouched", async () => {
  const { context, page } = await open("/notes/", { storage: { "ui-lang": "ar" } });
  const info = await page.evaluate(() => ({
    count: document.querySelector(".page-listing > p").textContent,
    date: document.querySelector(".page-listing time").textContent,
    titles: [...document.querySelectorAll(".page-listing .desc a")].map((a) => a.textContent),
    tags: [...document.querySelectorAll(".page-listing .tag-link")].map((a) => a.textContent),
  }));
  assert.equal(info.count, "يوجد 3 عناصر تحت هذا المجلد.");
  assert.doesNotMatch(info.date, /Dec/);
  assert.ok(info.titles.includes("English note"));
  assert.ok(info.tags.every((t) => t === "sample"));
  await context.close();
});

test("404 page translated", async () => {
  const { context, page } = await open("/no-such-note", { storage: { "ui-lang": "ar" } });
  const text = await page.evaluate(() => document.querySelector("article").innerText);
  assert.match(text, /إما أن هذه الصفحة خاصة أو غير موجودة/);
  assert.match(text, /العودة للصفحة الرئيسية/);
  await context.close();
});

test("site title follows interface language", async () => {
  const title = async (lang) => {
    const { context, page } = await open(MIXED, { storage: { "ui-lang": lang } });
    const t = await page.evaluate(() => document.querySelector(".page-title").textContent.trim());
    await context.close();
    return t;
  };
  assert.equal(await title("en"), "Mohamed's Digital Garden");
  assert.equal(await title("ar"), "حديقة محمد الرقمية");
});

async function openPhone(path, opts = {}) {
  const { devices } = createRequire(import.meta.url)("playwright");
  const context = await browser.newContext({ ...devices["Pixel 5"], colorScheme: opts.colorScheme ?? "dark" });
  if (opts.storage) await context.addInitScript((s) => Object.entries(s).forEach(([k, v]) => localStorage.setItem(k, v)), opts.storage);
  const page = await context.newPage();
  await page.goto(server.url + path);
  await page.waitForLoadState("networkidle");
  return { context, page };
}

for (const lang of ["en", "ar"]) {
  test(`phone: site title breaks only between words (${lang})`, async () => {
    const { context, page } = await openPhone("/", { storage: { "ui-lang": lang } });
    const split = await page.evaluate(() => {
      const el = document.querySelector(".page-title a") ?? document.querySelector(".page-title");
      const text = el.firstChild;
      const words = [];
      const re = /\S+/g;
      let m;
      while ((m = re.exec(text.data))) {
        const r = document.createRange();
        r.setStart(text, m.index);
        r.setEnd(text, m.index + m[0].length);
        const lines = new Set([...r.getClientRects()].map((c) => Math.round(c.top)));
        if (lines.size > 1) words.push(m[0]);
      }
      return words;
    });
    assert.deepEqual(split, []);
    await context.close();
  });
}

test("phone: header fits in two lines and page doesn't scroll sideways", async () => {
  const { context, page } = await openPhone("/");
  const m = await page.evaluate(() => {
    const t = document.querySelector(".page-title");
    const lh = parseFloat(getComputedStyle(t).lineHeight) || parseFloat(getComputedStyle(t).fontSize) * 1.2;
    return { lines: t.getBoundingClientRect().height / lh, overflow: document.documentElement.scrollWidth - innerWidth };
  });
  assert.ok(m.lines <= 2.2, `title spans ${m.lines} lines`);
  assert.ok(m.overflow <= 0, `horizontal overflow ${m.overflow}px`);
  await context.close();
});

test("phone: header shares the paper texture", async () => {
  const { context, page } = await openPhone("/");
  const bg = await page.evaluate(() => getComputedStyle(document.querySelector(".sidebar.left")).backgroundImage);
  assert.match(bg, /feTurbulence|svg/);
  await context.close();
});

test("page declares light and dark color schemes", async () => {
  const { context, page } = await open("/");
  assert.equal(await page.getAttribute('meta[name="color-scheme"]', "content"), "light dark");
  await context.close();
});

test("arabic date and reading time are separated by an arabic comma on the correct side", async () => {
  const { context, page } = await open(MIXED, { locale: "ar-EG" });
  const meta = await page.evaluate(() => {
    const first = document.querySelector(".content-meta > *:first-child");
    const cs = getComputedStyle(first, "::after");
    return { comma: cs.content, end: getComputedStyle(first).marginInlineEnd, left: getComputedStyle(first).marginLeft };
  });
  assert.equal(meta.comma, '"،"');
  assert.equal(meta.end, "8px");
  assert.equal(meta.left, "8px");
  await context.close();
});

test("english date separator stays a latin comma", async () => {
  const { context, page } = await open(MIXED);
  const comma = await page.evaluate(() => getComputedStyle(document.querySelector(".content-meta > *:first-child"), "::after").content);
  assert.equal(comma, '","');
  await context.close();
});

test("local graph shows the whole garden", async () => {
  const { context, page } = await open("/");
  const cfg = await page.evaluate(() => JSON.parse(document.querySelector(".graph-container").dataset.cfg));
  assert.equal(cfg.depth, -1);
  await context.close();
});

test("graph labels are translated in arabic", async () => {
  const { context, page } = await open("/", { locale: "ar-EG" });
  assert.equal(await page.getAttribute(".global-graph-icon", "aria-label"), "التمثيل الكامل");
  await context.close();
});
