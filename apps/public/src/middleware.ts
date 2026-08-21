import { NextResponse, type NextRequest } from 'next/server';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type Locale,
} from '@cars/shared/i18n/runtime';
import {
  LOCALE_HEADER,
  isPublicLocalePath,
  stripLocalePrefix,
  withLocale,
} from '@cars/shared/seo/localeUrl';
import { safeInternalPath } from '@cars/shared/security';
import { ACCESS_TOKEN_COOKIE, AUTH_HINT_COOKIE } from '@/shared/auth/constants';

/** Private app surfaces — require a session cookie before the page shell loads.
 * `/account/favorites` is exempt: it already supports an anonymous localStorage-backed
 * "local" mode (see FavoritesContext/docs/FAVORITES.md) and must stay reachable without a
 * session, same as favoriting a listing from a car card works without logging in. */
function isSessionGatedPath(pathname: string): boolean {
  return (
    pathname === '/account' ||
    (pathname.startsWith('/account/') && pathname !== '/account/favorites') ||
    pathname === '/dashboard' ||
    pathname.startsWith('/dashboard/')
  );
}

/**
 * Soft session gate: ACCESS_TOKEN (real JWT) or cars_auth hint (survives brief access expiry
 * while the client refreshes). Not a security boundary — API still enforces auth.
 */
function hasSessionCookie(request: NextRequest): boolean {
  const access = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (access && access.length > 0) return true;
  const hint = request.cookies.get(AUTH_HINT_COOKIE)?.value;
  return Boolean(hint && hint.length > 0);
}

function redirectToLogin(request: NextRequest): NextResponse {
  const loginUrl = request.nextUrl.clone();
  loginUrl.pathname = '/login';
  const returnPath = safeInternalPath(
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
    '/',
  );
  loginUrl.search = `?redirect=${encodeURIComponent(returnPath)}`;
  return NextResponse.redirect(loginUrl);
}

/** Paths that stay outside locale prefixes (API, auth chrome, account, assets). */
function shouldSkipLocale(pathname: string): boolean {
  if (
    pathname.startsWith('/api') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/sitemaps') ||
    pathname === '/sitemap.xml' ||
    pathname === '/robots.txt' ||
    pathname === '/manifest.webmanifest' ||
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/account') ||
    pathname === '/login' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password'
  ) {
    return true;
  }
  // Static file extensions
  if (/\.[a-zA-Z0-9]+$/.test(pathname)) return true;
  return false;
}

function preferredLocale(request: NextRequest): Locale {
  const cookieLocale = request.cookies.get('locale')?.value;
  if (cookieLocale && (SUPPORTED_LOCALES as readonly string[]).includes(cookieLocale)) {
    return cookieLocale as Locale;
  }
  return DEFAULT_LOCALE;
}

function withLocaleHeaders(
  request: NextRequest,
  locale: Locale,
  url?: URL,
): NextResponse {
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, locale);
  const res = url
    ? NextResponse.rewrite(url, { request: { headers } })
    : NextResponse.next({ request: { headers } });
  res.cookies.set('locale', locale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });
  return res;
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isSessionGatedPath(pathname) && !hasSessionCookie(request)) {
    return redirectToLogin(request);
  }

  if (shouldSkipLocale(pathname)) {
    return NextResponse.next();
  }

  const { locale: pathLocale, path } = stripLocalePrefix(pathname);

  // Legacy /az/... → strip prefix (AZ is unprefixed)
  if (pathLocale === DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = search;
    return NextResponse.redirect(url, 308);
  }

  // /en or /ru alone (homepage) → `/` — home never carries a locale prefix
  if (pathLocale && path === '/') {
    const url = request.nextUrl.clone();
    url.pathname = '/';
    url.search = search;
    const res = NextResponse.redirect(url, 308);
    res.cookies.set('locale', pathLocale, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    });
    return res;
  }

  // /en/elaqe → rewrite to /elaqe + locale for RSC
  if (pathLocale) {
    const url = request.nextUrl.clone();
    url.pathname = path;
    return withLocaleHeaders(request, pathLocale, url);
  }

  // Bare public path
  if (isPublicLocalePath(path)) {
    const preferred = preferredLocale(request);

    // Concrete URL + en/ru preference → add prefix
    if (path !== '/' && preferred !== DEFAULT_LOCALE) {
      const url = request.nextUrl.clone();
      url.pathname = withLocale(preferred, path);
      url.search = search;
      return NextResponse.redirect(url, 308);
    }

    // Home (any cookie) or AZ concrete paths → serve unprefixed
    return withLocaleHeaders(request, path === '/' ? preferred : DEFAULT_LOCALE);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all pathnames except Next internals handled above in shouldSkipLocale.
     * Broad matcher — skip logic is in the middleware body.
     */
    '/((?!_next/static|_next/image).*)',
  ],
};
