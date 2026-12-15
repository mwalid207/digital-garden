# Mohamed Walid — Digital Garden

Personal notes, published at **https://notes.mohamedwalid.me**, built with [Quartz](https://quartz.jzhao.xyz) v5.

- **Text direction like Obsidian:** every paragraph, heading, list item and quote takes the direction of its first letter. Arabic shows right-to-left and English left-to-right, even inside the same note. Code blocks are always left-to-right.
- **AR / EN switch** in the toolbar for the site's own text (menus, search, dates). It follows the visitor's browser language on a first visit and remembers their choice. Your notes are never translated.
- **Black-and-white paper theme.** It follows the device's light/dark setting, with a manual toggle.

## Writing notes

Put Markdown files in `content/`. Folders become sections and `[[wikilinks]]` work as in Obsidian. `content/index.md` is the home page. The three files in `content/notes/` are samples you can delete.

## Preview locally

Needs Node 22.22 or newer.

```bash
npm ci
npm --prefix plugins/garden-i18n ci && npm --prefix plugins/garden-i18n run build
npx quartz plugin install
npx quartz build --serve
```

Then open http://localhost:8080.

## Tests

```bash
npm --prefix plugins/garden-i18n test   # direction + language logic
npm run test:site                        # builds the site and checks it in a browser
```

## Deploy on Cloudflare Pages (one-time setup)

1. In the Cloudflare dashboard, go to **Workers & Pages → Create → Pages → Connect to Git** and pick `mwalid207/digital-garden`.
2. Use these settings:

   | Setting | Value |
   |---|---|
   | Production branch | `main` |
   | Framework preset | None |
   | Build command | `bash scripts/cf-build.sh` |
   | Build output directory | `public` |
   | Environment variable | `NODE_VERSION` = `22.22.0` |

3. After the first deploy, open the project's **Custom domains** tab and add `notes.mohamedwalid.me`. The domain is on the same Cloudflare account, so Cloudflare creates the DNS record itself.
4. From then on, every push to `main` publishes the site.

## Fonts

IBM Plex Sans Arabic is used for headings and body text, and IBM Plex Mono for code. They are downloaded at build time and served from the site.

The Thmanyah font is **not** used. Its license (https://font.thmanyah.com/licenses) forbids hosting the font files on any website or server, and serving them as a web font. If Thmanyah gives you written permission (Ask@thmanyah.com), set the heading font in `quartz.config.yaml` under `configuration.theme.typography.header` and add the files as described in Quartz's font docs.

## Where things live

| Path | What |
|---|---|
| `quartz.config.yaml` | Site settings: title, domain, colors, fonts, plugins |
| `quartz/styles/custom.scss` | Paper texture and theme tweaks |
| `plugins/garden-i18n/` | Text-direction transformer and the AR/EN switch |
| `plugins/garden-i18n/src/lang/dictionary.ts` | Arabic wording of interface labels |
| `tests/site.test.mjs` | Browser tests for the built site |
| `scripts/cf-build.sh` | The Cloudflare build command |
