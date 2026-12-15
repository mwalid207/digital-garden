import { STORAGE_KEY, readStoredLang, resolveUiLang, type UiLang } from "../../lang/resolve";
import { formatDate, translateString } from "../../lang/translate";

// Regions holding interface text, and the parts inside them that are note content.
const INTERFACE_ROOTS =
  ".page-header, .sidebar, .page-footer, footer, .search, .breadcrumb-container, .content-meta, .backlinks, .toc, .graph, .page-listing, body[data-slug='404'] article";
// The 404 page's article is Quartz's own text, not a note.
const CONTENT =
  "body:not([data-slug='404']) article, .popover, .result-card:not(.no-match), .explorer-content, .backlinks ul, .toc ul, .page-listing .desc, .tag-link, .article-title, .breadcrumb-element:not(:first-child)";
const ATTRS = ["placeholder", "aria-label", "title"] as const;

type Seen = { orig: string; out: string };
const textSeen = new WeakMap<Text, Seen>();
const attrSeen = new WeakMap<Element, Map<string, Seen>>();

function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function currentLang(): UiLang {
  return document.documentElement.lang === "ar" ? "ar" : "en";
}

function isContent(el: Element | null): boolean {
  return !el || el.closest(CONTENT) !== null;
}

// Remember each value's English original; if the page changed it since we
// last wrote it, the new value is the new original.
function swap(seen: Seen | undefined, current: string, lang: UiLang): Seen {
  const orig = seen && current === seen.out ? seen.orig : current;
  return { orig, out: translateString(orig, lang) };
}

function applyIn(root: Element, lang: UiLang): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const parent = n.parentElement;
    if (isContent(parent) || parent?.closest("time")) continue;
    const next = swap(textSeen.get(n), n.data, lang);
    textSeen.set(n, next);
    if (n.data !== next.out) n.data = next.out;
  }
  for (const el of [root, ...root.querySelectorAll("*")]) {
    if (isContent(el)) continue;
    for (const name of ATTRS) {
      const value = el.getAttribute(name);
      if (value === null) continue;
      let map = attrSeen.get(el);
      if (!map) attrSeen.set(el, (map = new Map()));
      const next = swap(map.get(name), value, lang);
      map.set(name, next);
      if (value !== next.out) el.setAttribute(name, next.out);
    }
  }
  for (const t of root.querySelectorAll<HTMLTimeElement>("time[datetime]")) {
    if (isContent(t)) continue;
    const text = formatDate(t.dateTime, lang);
    if (t.textContent !== text) t.textContent = text;
  }
}

function applyUiLang(lang: UiLang): void {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === "ar" ? "rtl" : "ltr";
  for (const root of document.querySelectorAll(INTERFACE_ROOTS)) {
    // nested roots are covered by their outermost root
    if (root.parentElement?.closest(INTERFACE_ROOTS)) continue;
    applyIn(root, lang);
  }
}

let scheduled = false;
const observer = new MutationObserver(() => {
  if (scheduled || currentLang() === "en") return;
  scheduled = true;
  requestAnimationFrame(() => {
    scheduled = false;
    applyUiLang(currentLang());
  });
});

function toggle(): void {
  const lang: UiLang = currentLang() === "ar" ? "en" : "ar";
  try {
    storage()?.setItem(STORAGE_KEY, lang);
  } catch {
    // storage blocked: the choice lasts for this page view only
  }
  applyUiLang(lang);
  document.dispatchEvent(new CustomEvent("uilangchange", { detail: { lang } }));
}

function setup(): void {
  applyUiLang(resolveUiLang(readStoredLang(storage()), navigator.languages ?? [navigator.language]));
  for (const button of document.getElementsByClassName("lang-toggle")) {
    button.addEventListener("click", toggle);
    window.addCleanup(() => button.removeEventListener("click", toggle));
  }
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  window.addCleanup(() => observer.disconnect());
}

document.addEventListener("nav", setup);
