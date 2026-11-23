export const PAGES = [
  "home",
  "arena",
  "learn",
  "duel",
  "daily",
  "ranking",
  "history",
  "profile",
] as const;
export type Page = (typeof PAGES)[number];

export function initialPage(value: unknown): Page {
  return PAGES.includes(value as Page) ? (value as Page) : "home";
}
