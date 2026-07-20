export const DEFAULT_LISTING_PAGE_SIZE = 12;
export const DEFAULT_LISTING_SORT = 'createdAt,desc';

export function buildCarsApiQuery(searchParams: Record<string, string>, page: number): string {
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([k, v]) => {
    if (!v || k === 'page') return;
    if (k === 'extras') {
      v.split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((extra) => params.append('extras', extra));
      return;
    }
    params.set(k, v);
  });
  params.set('page', String(page));
  if (!params.has('size')) params.set('size', String(DEFAULT_LISTING_PAGE_SIZE));
  if (!params.has('sort')) params.set('sort', DEFAULT_LISTING_SORT);
  return params.toString();
}

export function listingFilterKey(searchParams: Record<string, string>): string {
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([k, v]) => {
    if (!v || k === 'page') return;
    if (k === 'extras') {
      v.split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((extra) => params.append('extras', extra));
      return;
    }
    params.set(k, v);
  });
  return params.toString();
}
