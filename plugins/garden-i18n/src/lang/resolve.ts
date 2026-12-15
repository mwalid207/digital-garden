export type UiLang = "ar" | "en";

export const STORAGE_KEY = "ui-lang";

/** Reads the saved choice; blocked or missing storage reads as "no choice". */
export function readStoredLang(storage: Pick<Storage, "getItem"> | undefined): string | null {
  try {
    return storage?.getItem(STORAGE_KEY) ?? null;
  } catch {
    return null;
  }
}

/** A saved valid choice wins; otherwise the first Arabic or English browser language. */
export function resolveUiLang(stored: string | null, languages: readonly string[]): UiLang {
  if (stored === "ar" || stored === "en") return stored;
  for (const l of languages) {
    const base = l.toLowerCase().split("-")[0];
    if (base === "ar" || base === "en") return base;
  }
  return "en";
}
