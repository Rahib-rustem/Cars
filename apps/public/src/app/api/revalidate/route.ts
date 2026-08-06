import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { SUPPORTED_LOCALES } from '@cars/shared/i18n/runtime';
import { stripLocalePrefix, withLocale } from '@cars/shared/seo/localeUrl';
import { getSiteUrl } from '@cars/shared/seo';

/**
 * Map public paths → App Router filesystem paths + all locale variants.
 */
function expandRevalidatePaths(path: string): string[] {
  const paths = new Set<string>([path]);
  const { path: bare } = stripLocalePrefix(path);

  for (const locale of SUPPORTED_LOCALES) {
    paths.add(withLocale(locale, bare));
  }
  paths.add(bare);

  const toInternal = (p: string): string | null => {
    if (p === '/elanlar') return '/cars';
    if (p === '/elanlar/yarat') return '/cars/create';
    if (p.startsWith('/elanlar/marka/')) {
      return p.replace('/elanlar/marka/', '/cars/make/');
    }
    if (p.startsWith('/elanlar/sheher/')) {
      return p.replace('/elanlar/sheher/', '/cars/city/');
    }
    if (p.startsWith('/elanlar/')) {
      return p.replace('/elanlar/', '/cars/');
    }
    if (p === '/' || p === '') return '/';
    if (p === '/haqqimizda') return '/about';
    if (p === '/elaqe') return '/contact';
    if (p === '/komek/tez-tez-verilen-suallar') return '/help/popular_questions';
    if (p === '/komek/alici-tehlukesizliyi') return '/help/safety';
    if (p === '/komek/avtosalonlar') return '/help/dealers';
    if (p === '/sehifeler/istifade-shertleri') return '/pages/terms-and-conditions';
    if (p === '/sehifeler/mexfilik') return '/pages/privacy';
    if (p === '/sehifeler/qaydalar') return '/pages/rules';
    if (p === '/sehifeler/qanunlar') return '/pages/law';
    if (p === '/sehifeler/sifarish-meslehetleri') return '/pages/order-recommendations';
    if (p === '/huquqi/kukiler') return '/legal/cookies';
    return null;
  };

  const internal = toInternal(bare);
  if (internal) paths.add(internal);

  return Array.from(paths);
}

/**
 * Best-effort push to IndexNow (Bing/Yandex — Google does not participate).
 * Never throws: a failed ping must not fail the revalidate response itself.
 */
async function pingIndexNow(paths: string[]): Promise<void> {
  const key = process.env.INDEXNOW_KEY?.trim();
  if (!key || paths.length === 0) return;

  const siteUrl = getSiteUrl();
  let host: string;
  try {
    host = new URL(siteUrl).host;
  } catch {
    return;
  }
  const urlList = paths.map((p) => new URL(p, siteUrl).toString());

  try {
    await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key, keyLocation: `${siteUrl}/${key}.txt`, urlList }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (err) {
    console.warn('IndexNow ping failed:', err);
  }
}

function secretsMatch(provided: string | null, expected: string | undefined): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function extractSecret(request: NextRequest): string | null {
  const auth = request.headers.get('authorization');
  if (auth?.startsWith('Bearer ')) {
    return auth.slice('Bearer '.length).trim();
  }
  const header = request.headers.get('x-revalidate-secret');
  if (header?.trim()) return header.trim();
  // Legacy query param — accepted briefly for rolling deploys
  return request.nextUrl.searchParams.get('secret');
}

/**
 * On-demand ISR invalidation for admin/publish hooks.
 * Prefer Authorization: Bearer <REVALIDATE_SECRET> (secret not in query/logs).
 * POST /api/revalidate?path=/elanlar/…&tag=cars
 */
export async function POST(request: NextRequest) {
  const secret = extractSecret(request);

  if (!secretsMatch(secret, process.env.REVALIDATE_SECRET)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const requested = request.nextUrl.searchParams.getAll('path').filter(Boolean);
  const tags = request.nextUrl.searchParams.getAll('tag').filter(Boolean);
  const paths = requested.flatMap(expandRevalidatePaths);

  for (const path of paths) {
    revalidatePath(path);
  }
  for (const tag of tags) {
    revalidateTag(tag);
  }

  await pingIndexNow(paths);

  return NextResponse.json({
    ok: true,
    revalidated: { paths, tags },
    at: new Date().toISOString(),
  });
}
