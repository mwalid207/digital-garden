# Digital Garden Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Quartz v5 garden at notes.mohamedwalid.me with per-block text direction, a runtime AR/EN interface switch, and a black-and-white paper theme, deployed by Cloudflare Pages.

**Architecture:** This repo is Quartz v5, merged from upstream at a pinned commit. One local plugin `plugins/garden-i18n` (categories `transformer` + `component`) adds `dir` attributes at build time and ships the `LanguageToggle` component with its client scripts. Theme and fonts live in `quartz.config.yaml` and `quartz/styles/custom.scss`. A Playwright smoke suite checks the built `public/` site.

**Tech Stack:** Quartz 5.5.0, TypeScript, Preact JSX, SCSS, unified/hast, vitest (plugin unit tests), node:test + Playwright (site tests), Cloudflare Pages.

**Spec:** `docs/superpowers/specs/2026-12-15-digital-garden-design.md`

## Global Constraints

- Upstream: `https://github.com/jackyzha0/quartz.git`, branch `v5`, commit `b3f999d60dded1997f651f7dd0fda29f3a4f6200`.
- Node `22.22.0` (`.node-version`).
- `configuration.locale: en-US`. `configuration.baseUrl: notes.mohamedwalid.me`. `configuration.pageTitle: Mohamed Walid`.
- Never commit any Thmanyah font file. Fonts: header `IBM Plex Sans Arabic` (weights 600, 700), body `IBM Plex Sans Arabic` (400, 500, 700), code `IBM Plex Mono` (400). Set `configuration.fonts.fontOrigin: selfHosted`.
- Theme colors: exactly the table in the spec's "Theme" section.
- localStorage key for interface language: `ui-lang`, values `"ar"` | `"en"`. Darkmode keeps its own key `theme`.
- Arabic date format: `Intl.DateTimeFormat("ar-u-nu-latn", { year: "numeric", month: "short", day: "numeric" })`. English: the same options with `"en-US"`.
- Commit messages end with the session attribution lines the harness supplies.

## Review Focus

1. **SPA navigation:** after clicking an internal link, the new page's interface is still in the chosen language and the toggle still works once (not twice). Pinned in Task 5, `nav keeps language`.
2. **First paint:** an Arabic-preferring visitor never sees `dir="ltr"` on `<html>`. The attribute is set in `beforeDOMLoaded`. Pinned in Task 5, `arabic browser gets rtl before scripts finish`.
3. **Dynamic interface:** search results and expanded explorer folders appear in Arabic when the UI is Arabic. Pinned in Task 5, `search ui translated`.
4. **localStorage unavailable** (blocked storage, private mode): language resolution falls back to browser detection and nothing throws. Pinned in Task 4, `resolveUiLang survives storage errors`.
5. **Code inside RTL notes:** `pre` stays LTR, and an Arabic paragraph that starts with an English word resolves LTR (first strong character, the same as Obsidian). Pinned in Task 3 (`pre gets ltr`) and Task 5 (`first strong char wins`).

---

### Task 1: Import Quartz v5 and base configuration

**Files:**
- Merge: upstream tree at the pinned commit
- Delete: upstream `docs/` (everything except `docs/superpowers/`), upstream `content/*`
- Modify: `quartz.config.yaml` (create it from `quartz.config.default.yaml` via `extends: default` if `npx quartz create` doesn't), `.gitignore` (add `.quartz/`, `public/`, `plugins/*/node_modules`, `plugins/*/dist`)
- Create: `content/index.md`, `content/notes/mixed-sample.md`, `content/notes/arabic-sample.md`, `content/notes/english-sample.md`

**Interfaces:**
- Produces: a buildable site, where `npx quartz build` writes `public/`. Sample notes used by Task 5: `content/notes/mixed-sample.md` holds, in order, an Arabic paragraph, an English paragraph, an Arabic paragraph starting with the English word `Quartz`, a fenced code block, an Arabic list, and a link to `[[english-sample]]`.

- [ ] **Step 1:** `git remote add upstream https://github.com/jackyzha0/quartz.git && git fetch upstream v5 && git merge --allow-unrelated-histories --no-edit b3f999d60dded1997f651f7dd0fda29f3a4f6200`. Expected: merge succeeds, `quartz/` exists.
- [ ] **Step 2:** `npm ci`. Expected: exit 0.
- [ ] **Step 3:** Remove upstream docs and content, then add the four sample notes. `index.md` is a short bilingual welcome. Write `quartz.config.yaml` with `extends: default` overriding: `pageTitle`, `baseUrl`, `locale`, `analytics: null`, the `theme.colors` from the spec, and the `fonts` from Global Constraints. Footer links: `GitHub: https://github.com/mwalid207`.
- [ ] **Step 4:** `npx quartz plugin install && npx quartz build`. Expected: exit 0, and `public/notes/mixed-sample.html` exists.
- [ ] **Step 5:** Commit: "Import Quartz v5 and base garden config".

### Task 2: Paper theme and typography

**Files:**
- Modify: `quartz/styles/custom.scss`

**Interfaces:**
- Consumes: the CSS variables Quartz derives from `theme.colors` (`--light`, `--lightgray`, `--gray`, `--darkgray`, `--dark`, `--secondary`, `--tertiary`, `--highlight`, `--textHighlight`) and `html[saved-theme="dark"|"light"]` from the darkmode plugin.
- Produces: the class-free styling the Task 5 tests assert on. `body` has a `background-image` containing `feTurbulence`. Links in `article` have `text-decoration-line: underline`. These title selectors get `unicode-bidi: plaintext; text-align: start`: `.article-title`, `.explorer li a`, `.backlinks li a`, `.search .result-card`, `.breadcrumb-element`, `.page-listing li a`.

- [ ] **Step 1:** Write the SCSS:
  - Paper noise: an inline `data:image/svg+xml` with `<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3">`, opacity ≈ 0.05 in light mode. In dark mode, use a second `background-image` with an inverted-tint noise at ≈ 0.04.
  - Underlined links.
  - The `plaintext` selectors above.
  - Headings `font-weight: 700`.
  - `article { line-height: 1.8 }`, because Arabic needs more leading.
- [ ] **Step 2:** `npx quartz build`. Expected: exit 0. Then `grep -c feTurbulence public/index.css`. Expected: ≥ 1. (Use the CSS file the build emits; find it with `ls public/*.css`.)
- [ ] **Step 3:** Commit: "Add paper black-and-white theme".

### Task 3: Local plugin with the `dir` transformer

**Files:**
- Create: `plugins/garden-i18n/`, scaffolded from `https://github.com/quartz-community/plugin-template` (copy `package.json`, `tsconfig*.json`, `tsup.config.ts`, `vitest.config.ts`; drop its example emitter, filter and components)
- Create: `plugins/garden-i18n/src/transformer.ts`, `plugins/garden-i18n/src/index.ts`
- Test: `plugins/garden-i18n/test/transformer.test.ts`
- Modify: `quartz.config.yaml` (add `- source: ./plugins/garden-i18n` with `order: 60`)

**Interfaces:**
- Produces: `export const GardenDir: QuartzTransformerPlugin<Partial<{ autoTags: string[] }>>` with `name: "GardenDir"`. Its `htmlPlugins()` returns one rehype plugin `rehypeDirAuto(autoTags: string[])`, also exported for tests. Default `autoTags = ["p","h1","h2","h3","h4","h5","h6","li","blockquote","td","th","dt","dd","figcaption"]`, plus any `.callout-title` element. In `package.json` the `quartz` manifest has `name: "garden-i18n"` and `category: ["transformer","component"]`. The entry module has **no default export**.

- [ ] **Step 1: Write failing tests** in `test/transformer.test.ts`. Run markdown through `unified().use(remarkParse).use(remarkRehype).use(rehypeDirAuto(defaults))` and assert on the hast:
  - `p gets auto`: `"مرحبا"` → `<p dir="auto">`
  - `headings get auto`: `# عنوان` → `<h1 dir="auto">`
  - `li gets auto`: each `<li>` of a list has `dir="auto"`
  - `pre gets ltr`: a fenced block → `<pre dir="ltr">`, and its `<code>` has no `dir`
  - `existing dir kept`: raw HTML `<p dir="rtl">x</p>` keeps `dir="rtl"`
  - `callout title gets auto`: an element with class `callout-title` → `dir="auto"`
- [ ] **Step 2:** `npm --prefix plugins/garden-i18n ci && npm --prefix plugins/garden-i18n test`. Expected: FAIL, `rehypeDirAuto` not exported.
- [ ] **Step 3:** Implement `rehypeDirAuto` with `unist-util-visit`. Set `dir` only when it is absent.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** `npm --prefix plugins/garden-i18n run build && npx quartz plugin add ./plugins/garden-i18n && npx quartz build`. Then `grep -c 'dir="auto"' public/notes/mixed-sample.html`. Expected: ≥ 5.
- [ ] **Step 6:** Commit: "Add per-block text direction transformer".

### Task 4: LanguageToggle component (dictionary, resolution, translation)

**Files:**
- Create: `plugins/garden-i18n/src/lang/resolve.ts`, `plugins/garden-i18n/src/lang/dictionary.ts`, `plugins/garden-i18n/src/lang/translate.ts`
- Create: `plugins/garden-i18n/src/components/LanguageToggle.tsx`, `plugins/garden-i18n/src/components/index.ts`
- Create: `plugins/garden-i18n/src/components/scripts/lang-early.inline.ts`, `plugins/garden-i18n/src/components/scripts/lang.inline.ts`
- Create: `plugins/garden-i18n/src/components/styles/lang.scss`
- Test: `plugins/garden-i18n/test/resolve.test.ts`, `plugins/garden-i18n/test/translate.test.ts`
- Modify: `plugins/garden-i18n/package.json` (`quartz.components.LanguageToggle` with `defaultPosition: "left"`, `defaultPriority: 31`), `quartz.config.yaml` (layout for the plugin: `position: left, priority: 31, group: toolbar`)

**Interfaces:**
- Produces:
  - `type UiLang = "ar" | "en"`
  - `resolveUiLang(stored: string | null, languages: readonly string[]): UiLang`
  - `readStoredLang(storage: Pick<Storage,"getItem"> | undefined): string | null`. Catches and returns `null` on throw.
  - `AR: Record<string,string>`. Exact English source string → Arabic.
  - `AR_TEMPLATES: Array<{ en: RegExp; ar: (m: RegExpMatchArray) => string }>`. Covers at least `/^(\d+) min read$/` → `` `${n} دقيقة قراءة` ``, the "N items under this folder/tag" strings, and "Found N results".
  - `translateString(s: string, lang: UiLang): string`. Trims for lookup, keeps the surrounding whitespace, and returns the input unchanged when it has no entry or `lang === "en"`.
  - `formatDate(iso: string, lang: UiLang): string`
  - `INTERFACE_ROOTS = ".page-header, .sidebar, .page-footer, footer, .search, .breadcrumb-container, .content-meta, .backlinks, .toc, .graph"`. Exclude anything inside `article` or `.popover`.
  - `LanguageToggle` renders `<button class="lang-toggle" type="button" aria-label="Switch language"><span class="lang-to-ar">ع</span><span class="lang-to-en">EN</span></button>`. CSS shows `.lang-to-ar` when `html[lang=en]` and `.lang-to-en` when `html[lang=ar]`.
  - `lang-early.inline.ts` is the `beforeDOMLoaded` script. It sets `document.documentElement.lang` and `.dir` (`rtl` for ar) from `resolveUiLang(readStoredLang(localStorage), navigator.languages)`.
  - `lang.inline.ts` is the `afterDOMLoaded` script. On `nav` it calls `applyUiLang(lang)`, which walks text nodes and the `placeholder`/`aria-label`/`title` attributes under `INTERFACE_ROOTS`. It keeps originals in a `WeakMap<Node, string>` and sets `<time datetime>` text via `formatDate`. It attaches one `MutationObserver` per root, cleaned up with `window.addCleanup`. A click toggles, stores `ui-lang`, calls `applyUiLang`, and dispatches `CustomEvent("uilangchange", { detail: { lang } })`.

- [ ] **Step 1: Write failing tests**
  - `resolve.test.ts`:
    - `stored wins`: `resolveUiLang("en", ["ar-EG"]) === "en"`
    - `arabic browser`: `resolveUiLang(null, ["ar-EG","en-US"]) === "ar"`
    - `first of ar/en wins`: `resolveUiLang(null, ["fr-FR","en-GB","ar"]) === "en"`
    - `fallback en`: `resolveUiLang(null, ["fr-FR"]) === "en"`
    - `invalid stored ignored`: `resolveUiLang("de", ["ar"]) === "ar"`
    - `resolveUiLang survives storage errors`: `readStoredLang({ getItem() { throw new Error("blocked") } }) === null`
  - `translate.test.ts`:
    - `"Search"` → ar is non-empty and not `"Search"`
    - `"  Table of Contents\n"` → ar keeps its leading and trailing whitespace
    - `"5 min read"` → `"5 دقيقة قراءة"`
    - unknown `"Mohamed Walid"` → unchanged
    - `lang "en"` returns the input
    - `formatDate("2026-12-15T00:00:00.000Z","ar")` matches `/2026/` and contains no `"Dec"`
- [ ] **Step 2:** `npm --prefix plugins/garden-i18n test`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement `resolve.ts`, `translate.ts`, and `dictionary.ts`. Build the dictionary by pairing each string in `en-US` with `ar-SA` from `quartz/i18n/locales/` and from `node_modules/@quartz-community/{explorer,search,table-of-contents,backlinks,graph,darkmode,reader-mode,footer,breadcrumbs,content-meta,tag-page,folder-page,note-properties}`'s locale files (`dist` or `src`, whichever ships). Hand-write any missing ones.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Implement the component, both scripts and the SCSS. The early script is bundled self-contained, with no imports left at runtime.
- [ ] **Step 6:** `npm --prefix plugins/garden-i18n run build && npx quartz build`. Then `grep -c 'lang-toggle' public/index.html`. Expected: ≥ 1.
- [ ] **Step 7:** Commit: "Add runtime AR/EN interface switch".

### Task 5: Site tests (Playwright against the built site)

**Files:**
- Create: `scripts/serve-public.mjs`. A Node `http` static server for `public/` that resolves `/x` → `x.html` and `/dir/` → `dir/index.html`, and exports `start(port): Promise<{ close(): Promise<void> }>`.
- Create: `tests/site.test.mjs` (node:test + `require('playwright')` chromium, `deviceScaleFactor: 1`)
- Modify: root `package.json`: add `"test:site": "npx quartz build && node --test tests/"`

**Interfaces:**
- Consumes: the sample notes from Task 1, the selectors from Tasks 2 to 4, and the `ui-lang` key.

- [ ] **Step 1: Write the tests**
  - `paragraph direction`: on `/notes/mixed-sample`, the Arabic `p` has computed `direction` `rtl` and the English `p` has `ltr`. This holds in both UI languages.
  - `first strong char wins`: the paragraph starting with `Quartz` computes `ltr`.
  - `pre stays ltr`: `pre` computes `ltr` with UI in Arabic.
  - `arabic browser gets rtl before scripts finish`: context `locale: "ar-EG"`. Use `page.route` to delay every `*.js` request except inline scripts by 2 s. Read `document.documentElement.dir` at `domcontentloaded`. Expected `"rtl"`.
  - `english browser default`: `locale: "en-US"`. `html[lang=en]`, `dir=ltr`.
  - `toggle switches and persists`: click `.lang-toggle`. Then `html[dir=rtl]`, the explorer heading text differs from English, and `localStorage["ui-lang"] === "ar"`. After a reload it is still `rtl`.
  - `nav keeps language`: in Arabic, click the `english-sample` link (an SPA nav). Then still `rtl` and interface text is still Arabic. Click the toggle once → `ltr`.
  - `search ui translated`: in Arabic, open search. The placeholder is Arabic. Type `sample`; the results header text contains no `"result"`.
  - `theme follows device`: `colorScheme: "dark"` → `html[saved-theme=dark]` and the body background color luminance < 0.1. `colorScheme: "light"` → luminance > 0.9.
  - `note content untouched`: in Arabic, the English paragraph's text in `article` is byte-identical to English mode.
- [ ] **Step 2:** `npm run test:site`. Expected: all pass. Fix the implementation (not the tests) in the owning task's files if any fail.
- [ ] **Step 3:** Save screenshots for the user at `deviceScaleFactor: 2` (light+en, dark+ar) to the scratchpad. Don't commit them.
- [ ] **Step 4:** Commit: "Add site tests".

### Task 6: Cloudflare deployment

**Files:**
- Create: `scripts/cf-build.sh`
- Create: `README.md` (writing notes, local preview, deploy steps, font note)

**Interfaces:**
- Produces: the build entry Cloudflare runs, `bash scripts/cf-build.sh`, output `public/`.

- [ ] **Step 1:** Write `scripts/cf-build.sh` (`set -euo pipefail`):
  1. `git fetch --unshallow || true`
  2. `npm ci`
  3. `npm --prefix plugins/garden-i18n ci`
  4. `npm --prefix plugins/garden-i18n run build`
  5. `npx quartz plugin install`
  6. `npx quartz build`
- [ ] **Step 2:** Verify from a clean clone: `git clone . /tmp/<scratch>/clean && cd …/clean && bash scripts/cf-build.sh`. Expected: exit 0, `public/index.html` exists, and `public/CNAME` contains `notes.mohamedwalid.me`.
- [ ] **Step 3:** Write the README's deploy section for the user's own clicks:
  1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → `mwalid207/digital-garden`.
  2. Production branch `main`, framework `None`, build command `bash scripts/cf-build.sh`, output `public`, env `NODE_VERSION=22.22.0`.
  3. After the first deploy: Custom domains → add `notes.mohamedwalid.me`. Cloudflare adds the CNAME because the zone is on the same account.
  4. Merge this branch into `main` to publish.

  Also note: Thmanyah isn't used because of its license. To switch to it later with written permission, change `theme.typography.header`.
- [ ] **Step 4:** Commit: "Add Cloudflare Pages build and README".
