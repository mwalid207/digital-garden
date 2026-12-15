import { AR, AR_TEMPLATES } from "./dictionary";
import type { UiLang } from "./resolve";

/** Translates one interface string, keeping its surrounding whitespace. */
export function translateString(s: string, lang: UiLang): string {
  if (lang === "en") return s;
  const core = s.trim();
  if (!core) return s;
  let ar = AR[core];
  if (ar === undefined) {
    for (const t of AR_TEMPLATES) {
      const m = core.match(t.en);
      if (m) {
        ar = t.ar(m);
        break;
      }
    }
  }
  if (ar === undefined) return s;
  const start = s.indexOf(core);
  return s.slice(0, start) + ar + s.slice(start + core.length);
}

// UTC, matching the date Quartz prints at build time (Cloudflare builds in UTC).
const DATE_OPTS: Intl.DateTimeFormatOptions = { year: "numeric", month: "short", day: "2-digit", timeZone: "UTC" };

export function formatDate(iso: string, lang: UiLang): string {
  return new Date(iso).toLocaleDateString(lang === "ar" ? "ar-u-nu-latn" : "en-US", DATE_OPTS);
}
