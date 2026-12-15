// Runs in <head> before paint: set the interface language and page direction
// so an Arabic visitor never sees a left-to-right layout first.
import { readStoredLang, resolveUiLang } from "../../lang/resolve";

// When the browser blocks storage (e.g. "block all cookies"), reading
// localStorage throws and takes other scripts down with it. Put an in-memory
// stand-in in its place so the site keeps working; choices last one page view.
function usableStorage(): Storage | undefined {
  try {
    const s = window.localStorage;
    s.getItem("ui-lang");
    return s;
  } catch {
    return undefined;
  }
}

let storage = usableStorage();
if (!storage) {
  const mem = new Map<string, string>();
  const shim: Storage = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => void mem.set(k, String(v)),
    removeItem: (k) => void mem.delete(k),
    clear: () => mem.clear(),
    key: (i) => [...mem.keys()][i] ?? null,
    get length() {
      return mem.size;
    },
  };
  try {
    Object.defineProperty(window, "localStorage", { configurable: true, value: shim });
    storage = shim;
  } catch {
    storage = undefined;
  }
}

const lang = resolveUiLang(readStoredLang(storage), navigator.languages ?? [navigator.language]);
document.documentElement.lang = lang;
document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
