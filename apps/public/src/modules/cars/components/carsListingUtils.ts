import { normalizeEngineSizeCc } from './carFilterUtils';

export const DEFAULT_LISTING_PAGE_SIZE = 12;
export const DEFAULT_LISTING_SORT = 'createdAt,desc';

function appendFilterParam(params: URLSearchParams, k: string, v: string) {
  if (k === 'extras') {
    v.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((extra) => params.append('extras', extra));
    return;
  }
  if (k === 'engineSizeMin' || k === 'engineSizeMax') {
    const cc = normalizeEngineSizeCc(v);
    if (cc) params.set(k, cc);
    return;
  }
  params.set(k, v);
}

export function buildCarsApiQuery(searchParams: Record<string, string>, page: number): string {
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([k, v]) => {
    if (!v || k === 'page') return;
    appendFilterParam(params, k, v);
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
    appendFilterParam(params, k, v);
  });
  return params.toString();
}
