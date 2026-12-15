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
