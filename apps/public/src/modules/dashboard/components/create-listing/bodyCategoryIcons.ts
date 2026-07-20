/**
 * Body-category silhouette icons (fallback when API omits iconUrl).
 * Files: apps/public/public/body-categories/{id}.png
 * Populate via: npm run catalog:migrate-media:icons
 */

const LOCAL = (id: string) => `/body-categories/${id}.png`;

const BODY_CATEGORY_IDS = [
  '1', '2', '3', '4', '5', '6', '8', '11', '14', '21', '28',
  '61', '62', '63', '64', '65', '66', '67', '68', '69', '70', '71', '72', '73', '74', '75',
] as const;

export const BODY_CATEGORY_ICONS: Record<string, string> = Object.fromEntries(
  BODY_CATEGORY_IDS.map((id) => [id, LOCAL(id)]),
);

export function bodyCategoryIconUrl(id: string, apiIconUrl?: string | null): string {
  if (apiIconUrl?.trim()) {
    return apiIconUrl.trim();
  }
  return BODY_CATEGORY_ICONS[id] ?? LOCAL(id);
}
