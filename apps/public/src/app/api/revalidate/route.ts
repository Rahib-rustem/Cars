import { revalidatePath, revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { SUPPORTED_LOCALES } from '@cars/shared/i18n/runtime';
import { stripLocalePrefix, withLocale } from '@cars/shared/seo/localeUrl';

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
 * On-demand ISR invalidation for admin/publish hooks.
 * POST /api/revalidate?secret=…&path=/elanlar/…&tag=cars
 */
export async function POST(request: NextRequest) {
  const secret = request.nextUrl.searchParams.get('secret');

  if (!secret || secret !== process.env.REVALIDATE_SECRET) {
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

  return NextResponse.json({
    ok: true,
    revalidated: { paths, tags },
    at: new Date().toISOString(),
  });
}
