/**
 * Body-category silhouette icons (fallback when API omits iconUrl).
 * Files: apps/public/public/body-categories/{id}.png
 * Populate via: npm run catalog:migrate-media:icons
 */

const LOCAL = (id: string) => `/body-categories/${id}.png`;

// "14" is "Furqon" (cargo/panel van) in the current real-catalog id scheme —
// NOT the same category as "19" ("Van"), despite both translating loosely to
// "van" in English. They only collide in our numbering by coincidence: this
// icon was originally scraped under the external source's OLD public-catalog
// id scheme, where id 14 happened to be named "Van" there too. A prior fix wrongly
// treated that as "the same category renumbered" and moved the file to "19",
// which broke Furqon's real icon (used by 312 generations) to relabel an id
// ("19") that has zero real usage in our generation data. Reverted: the file
// stays at "14" (Furqon), and "19" (Van) has no verified icon — falls back
// to the generic silhouette rather than guessing.
const BODY_CATEGORY_IDS = [
  '1', '2', '3', '4', '5', '6', '8', '11', '14', '21', '28',
  '61', '62', '63', '64', '65', '66', '67', '68', '69', '70', '71', '72', '73', '74', '75',
] as const;

export const BODY_CATEGORY_ICONS: Record<string, string> = Object.fromEntries(
  BODY_CATEGORY_IDS.map((id) => [id, LOCAL(id)]),
);

/** Returns null (never a guessed path) for a category id with no known icon —
 * callers fall back to a generic car silhouette. Previously this fell through
 * to `LOCAL(id)` for ANY id, including ones never in BODY_CATEGORY_IDS (e.g.
 * "26" Karvan — no file has ever existed for it), silently defeating the
 * whitelist and causing a guaranteed-404 <img> request on every render. */
export function bodyCategoryIconUrl(id: string, apiIconUrl?: string | null): string | null {
  if (apiIconUrl?.trim()) {
    return apiIconUrl.trim();
  }
  return BODY_CATEGORY_ICONS[id] ?? null;
}
