import type { Direction, Locale } from "../types";

/** Text direction for a supported locale. */
export function getDirection(locale: Locale): Direction {
  return locale === "ar" ? "rtl" : "ltr";
}

/** Join class names, dropping falsey values. */
export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}

/** Coerce arbitrary input to a supported locale, falling back to English. */
export function toLocale(value: unknown): Locale {
  return value === "ar" ? "ar" : "en";
}
