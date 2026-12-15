// Runs in <head> before paint: set the interface language and page direction
// so an Arabic visitor never sees a left-to-right layout first.
import { readStoredLang, resolveUiLang } from "../../lang/resolve";

let storage: Storage | undefined;
try {
  storage = window.localStorage;
} catch {
  storage = undefined;
}
const lang = resolveUiLang(readStoredLang(storage), navigator.languages ?? [navigator.language]);
document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
