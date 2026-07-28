import { toSeoSlug } from './slug';

type CarSlugInput = {
  id: number;
  slug?: string | null;
  make?: string;
  model?: string;
  year?: number;
};

/**
 * Canonical listing slug: `{id}-{make}-{model}-{year}`.
 * Converts legacy `{make}-{model}-{year}-{id}` when API still returns old rows.
 */
export function carListingSlug(car: CarSlugInput): string {
  const id = car.id;
  const raw = car.slug?.trim();
  if (raw && /^\d+-/.test(raw)) {
    return raw;
  }
  if (raw) {
    const legacy = raw.match(/^(.+)-(\d+)$/);
    if (legacy && legacy[2] === String(id)) {
      return `${id}-${legacy[1]}`;
    }
  }
  if (car.make && car.model && car.year) {
    return `${id}-${toSeoSlug(`${car.make} ${car.model} ${car.year}`)}`;
  }
  return raw || String(id);
}
