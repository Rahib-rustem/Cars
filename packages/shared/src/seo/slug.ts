import { PATH_CATALOG, PATH_HUB_CITY, PATH_HUB_MAKE } from './paths';

/**
 * URL-safe slug for SEO hubs — keep in sync with backend SlugService.toSlug.
 */
export function toSeoSlug(input: string | null | undefined): string {
  if (!input?.trim()) return '';

  let normalized = input
    .toLowerCase()
    .replace(/ə/g, 'e')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ğ/g, 'g')
    .replace(/ş/g, 'sh')
    .replace(/ç/g, 'ch')
    .replace(/ı/g, 'i');

  normalized = normalized.normalize('NFD').replace(/\p{M}/gu, '');
  normalized = normalized.replace(/\s+/g, '-');
  normalized = normalized.replace(/[^\w-]/g, '');
  normalized = normalized.replace(/-{2,}/g, '-');
  normalized = normalized.replace(/^-+|-+$/g, '');

  return normalized;
}

export function makeHubPath(make: string): string {
  return `${PATH_CATALOG}/${PATH_HUB_MAKE}/${toSeoSlug(make)}`;
}

export function modelHubPath(make: string, model: string): string {
  return `${PATH_CATALOG}/${PATH_HUB_MAKE}/${toSeoSlug(make)}/${toSeoSlug(model)}`;
}

export function yearHubPath(make: string, model: string, year: string | number): string {
  return `${PATH_CATALOG}/${PATH_HUB_MAKE}/${toSeoSlug(make)}/${toSeoSlug(model)}/${year}`;
}

export function cityHubPath(city: string): string {
  return `${PATH_CATALOG}/${PATH_HUB_CITY}/${toSeoSlug(city)}`;
}
