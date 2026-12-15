# Digital Garden — Design

## Intent

A personal digital garden for Mohamed Walid, published at **https://notes.mohamedwalid.me**, built with Quartz. Most notes are pure Arabic or a mix of Arabic and English in the same note. The site should be calm and minimal, read well in both languages, and stay out of the way of writing.

## Goals

1. **Content direction like Obsidian.** Every block (paragraph, heading, list item, quote, table cell) picks its own direction from its first strong character, whatever the interface language. Code blocks are always left-to-right.
2. **Interface language switch.** An AR / EN button switches the site's own text (menus, search, table of contents, backlinks, graph title, footer, dates, reading time). The page layout flips with it (`<html dir>`). On a first visit it follows the browser's preferred languages. The reader's choice is remembered.
3. **Black and white paper theme.**
   - Light: near-black text on an off-white, paper-textured background.
   - Dark: the reverse.
   - It follows the device's light/dark setting automatically and has a manual toggle. A manual choice is remembered until the device setting changes again. This is Quartz's darkmode plugin's existing behavior.
4. **Fonts:** IBM Plex Sans Arabic for body text. It includes Latin, so English matches. IBM Plex Mono for code.
5. **Hosting:** Cloudflare Pages, built from this GitHub repo, on the custom domain `notes.mohamedwalid.me`. The domain's DNS is already on Cloudflare.

## Non-goals

- Translating the notes themselves. Only the interface changes language.
- Separate `/ar` and `/en` URL trees (approach B, rejected).
- Per-language SEO for the interface.

## Anti-goals

- English or left-to-right layout flashing before Arabic applies for an Arabic visitor.
- An Arabic paragraph rendered right-aligned in an English UI (or the reverse) with punctuation in the wrong place.
- Any font file shipped whose license forbids web hosting.

## Constraints

- **Quartz v5.** Upstream `jackyzha0/quartz`, branch `v5`, pinned at commit `b3f999d60dded1997f651f7dd0fda29f3a4f6200` (v5.5.0). Requires Node ≥ 22.22.
- Quartz sets interface strings once, at build time, from `configuration.locale`. Each community plugin carries its own `en-US` and `ar-SA` strings.
- **Thmanyah license** (https://font.thmanyah.com/licenses) forbids hosting or uploading the font files to any site or server, and making them downloadable through web embedding. **Thmanyah is not used.** Headings use IBM Plex Sans Arabic 700. The heading font is one config value (`configuration.theme.typography.header`), so it can be swapped later if Thmanyah grants written permission.

## Approaches

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| **A** | Build once with `locale: en-US`. A client script swaps interface strings to Arabic from a dictionary and sets `<html lang/dir>`. | One URL per note, instant switch, simple build. Search engines index only the English interface. | **Chosen** by the user. |
| B | Build twice (`/ar/…`, `/en/…`); the button jumps between them. | Native strings per build, but every note is duplicated, builds double, links get messy. Only worth it for translated notes. | Rejected |
| C | Single fixed interface language. | Doesn't provide the switch. | Rejected |

## Design

### Content direction (build time)

A rehype transformer in a local Quartz plugin adds `dir="auto"` to `p, h1–h6, li, blockquote, td, th, dt, dd, figcaption` and to callout titles. It adds `dir="ltr"` to `pre`. Inline `code` is left alone. Interface elements that show note titles (article title, explorer entries, backlinks, search results, breadcrumbs, page lists) get `unicode-bidi: plaintext; text-align: start` in CSS, so a title is laid out by its own script.

### Interface language (client side)

- Storage: `localStorage["ui-lang"]` is `"ar"` or `"en"`.
- Resolution: if a stored value exists, use it. Otherwise use `"ar"` if the first entry of `navigator.languages` that is `ar*` or `en*` is Arabic. Otherwise use `"en"`.
- Runs before paint (`beforeDOMLoaded`): sets `<html lang>` and `<html dir>`.
- After DOM load and on every SPA `nav`: translates text nodes and the `placeholder`, `aria-label` and `title` attributes inside interface regions. That means everything except `article` and the popover content. Originals are kept so switching back restores them. Dates (`time[datetime]`) are reformatted with `Intl.DateTimeFormat` (`ar-u-nu-latn` for Arabic, `en-US` for English). A `MutationObserver` covers dynamic UI (search results, explorer folders).
- Button: shows `ع` in English mode and `EN` in Arabic mode. It sits in the toolbar next to the darkmode toggle.
- Dictionary: English → Arabic, taken from the `ar-SA` locale files of the enabled plugins and core Quartz. It supports templated entries such as `{minutes} min read`.

### Theme

| Token | Light | Dark |
|---|---|---|
| light (background) | `#f7f5f0` | `#121212` |
| lightgray | `#e4e1da` | `#2a2a2a` |
| gray | `#8a8780` | `#7a7a7a` |
| darkgray | `#2b2b2b` | `#d6d6d6` |
| dark (text/headings) | `#111111` | `#f2f2f2` |
| secondary (links) | `#111111` | `#f2f2f2` |
| tertiary (hover) | `#555555` | `#bbbbbb` |
| highlight | `rgba(0,0,0,0.05)` | `rgba(255,255,255,0.06)` |
| textHighlight | `#00000018` | `#ffffff22` |

Links are distinguished by underline, not color. The paper texture is an inline SVG `feTurbulence` noise as a `background-image` on `body`. It is low opacity in light mode, and in dark mode it uses `mix-blend-mode`-equivalent opacity so it reads as dark paper. There is no image asset.

### Hosting

- Cloudflare Pages project connected to `mwalid207/digital-garden`.
- Production branch: `main`.
- Build command: `bash scripts/cf-build.sh`. Output directory: `public`. Env: `NODE_VERSION=22.22.0`.
- Custom domain `notes.mohamedwalid.me` is added in the Pages project, and Cloudflare creates the CNAME.
- `baseUrl: notes.mohamedwalid.me`.

## Left to the builder

- Exact Arabic wording where a plugin has no `ar-SA` string.
- Noise parameters of the paper texture, within "barely visible".
- Sample notes in `content/`.
