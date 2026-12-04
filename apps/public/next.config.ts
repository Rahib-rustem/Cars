import type { NextConfig } from 'next';

/**
 * Canonical public URLs use Azerbaijani path segments (SEO).
 * App Router folders stay English; rewrites map AZ → internal routes.
 * Old English URLs 301 → AZ.
 */
/** Legacy English → canonical AZ paths (unprefixed; en/ru get prefixes via middleware). */
const azPathRedirects = [
  { source: '/cars', destination: '/elanlar', permanent: true },
  { source: '/cars/create', destination: '/elanlar/yarat', permanent: true },
  { source: '/cars/make/:make', destination: '/elanlar/marka/:make', permanent: true },
  {
    source: '/cars/make/:make/:model',
    destination: '/elanlar/marka/:make/:model',
    permanent: true,
  },
  {
    source: '/cars/make/:make/:model/:year',
    destination: '/elanlar/marka/:make/:model/:year',
    permanent: true,
  },
  { source: '/cars/city/:city', destination: '/elanlar/sheher/:city', permanent: true },
  { source: '/cars/:slug', destination: '/elanlar/:slug', permanent: true },

  { source: '/about', destination: '/haqqimizda', permanent: true },
  { source: '/contact', destination: '/elaqe', permanent: true },
  { source: '/faq', destination: '/komek/tez-tez-verilen-suallar', permanent: true },
  {
    source: '/help/popular_questions',
    destination: '/komek/tez-tez-verilen-suallar',
    permanent: true,
  },
  { source: '/help/safety', destination: '/komek/alici-tehlukesizliyi', permanent: true },
  { source: '/help/dealers', destination: '/komek/avtosalonlar', permanent: true },
  { source: '/help/posting-rules', destination: '/sehifeler/qaydalar', permanent: true },

  { source: '/pages/terms-and-conditions', destination: '/sehifeler/istifade-shertleri', permanent: true },
  { source: '/terms', destination: '/sehifeler/istifade-shertleri', permanent: true },
  { source: '/legal/terms', destination: '/sehifeler/istifade-shertleri', permanent: true },
  { source: '/pages/privacy', destination: '/sehifeler/mexfilik', permanent: true },
  { source: '/legal/privacy', destination: '/sehifeler/mexfilik', permanent: true },
  { source: '/pages/rules', destination: '/sehifeler/qaydalar', permanent: true },
  { source: '/pages/law', destination: '/sehifeler/qanunlar', permanent: true },
  {
    source: '/pages/order-recommendations',
    destination: '/sehifeler/sifarish-meslehetleri',
    permanent: true,
  },
  { source: '/legal/cookies', destination: '/huquqi/kukiler', permanent: true },
  { source: '/dealers', destination: '/avtosalonlar', permanent: true },
  { source: '/dealers/:slug', destination: '/avtosalonlar/:slug', permanent: true },
  { source: '/pages/resources', destination: '/sehifeler/resurslar', permanent: true },
  { source: '/pages/customs-calculator', destination: '/sehifeler/gomruk-kalkulyatoru', permanent: true },
  { source: '/blog', destination: '/bloq', permanent: true },
  { source: '/blog/:slug', destination: '/bloq/:slug', permanent: true },
  { source: '/search', destination: '/axtaris', permanent: true },
] as const;

const azPathRewrites = [
  { source: '/elanlar', destination: '/cars' },
  { source: '/elanlar/yarat', destination: '/cars/create' },
  { source: '/elanlar/marka/:make', destination: '/cars/make/:make' },
  { source: '/elanlar/marka/:make/:model', destination: '/cars/make/:make/:model' },
  { source: '/elanlar/marka/:make/:model/:year', destination: '/cars/make/:make/:model/:year' },
  { source: '/elanlar/sheher/:city', destination: '/cars/city/:city' },
  { source: '/elanlar/:slug', destination: '/cars/:slug' },

  { source: '/haqqimizda', destination: '/about' },
  { source: '/elaqe', destination: '/contact' },
  { source: '/komek/tez-tez-verilen-suallar', destination: '/help/popular_questions' },
  { source: '/komek/alici-tehlukesizliyi', destination: '/help/safety' },
  { source: '/komek/avtosalonlar', destination: '/help/dealers' },
  { source: '/sehifeler/istifade-shertleri', destination: '/pages/terms-and-conditions' },
  { source: '/sehifeler/mexfilik', destination: '/pages/privacy' },
  { source: '/sehifeler/qaydalar', destination: '/pages/rules' },
  { source: '/sehifeler/qanunlar', destination: '/pages/law' },
  { source: '/sehifeler/sifarish-meslehetleri', destination: '/pages/order-recommendations' },
  { source: '/huquqi/kukiler', destination: '/legal/cookies' },
  { source: '/sehifeler/resurslar', destination: '/pages/resources' },
  { source: '/sehifeler/gomruk-kalkulyatoru', destination: '/pages/customs-calculator' },
  { source: '/bloq', destination: '/blog' },
  { source: '/bloq/:slug', destination: '/blog/:slug' },
  { source: '/axtaris', destination: '/search' },
] as const;

const isDev = process.env.NODE_ENV === 'development';

/**
 * Production CSP — no unsafe-eval; media/connect limited to our hosts + S3.
 * script/style still allow unsafe-inline (Next.js App Router / JSON-LD) until nonces.
 */
function buildProductionCsp(): string {
  const bucket = (process.env.AWS_S3_BUCKET || process.env.NEXT_PUBLIC_S3_BUCKET || '').trim();
  const region = (process.env.AWS_REGION || process.env.NEXT_PUBLIC_AWS_REGION || 'eu-north-1').trim();
  const catalogBase = (
    process.env.CATALOG_MEDIA_PUBLIC_BASE_URL ||
    process.env.NEXT_PUBLIC_CATALOG_ICON_BASE_URL ||
    process.env.NEXT_PUBLIC_MEDIA_BASE_URL ||
    ''
  ).trim();
  // Listing photos/videos + dealer logos — set on the backend as MEDIA_CDN_BASE_URL; the
  // frontend needs its own copy since this file only sees env vars from ITS OWN build/deploy,
  // not the backend's. Happens to share an origin with catalogBase today (same CloudFront
  // distribution), but kept as its own var so that's not a silent assumption.
  const mediaCdnBase = (
    process.env.MEDIA_CDN_BASE_URL ||
    process.env.NEXT_PUBLIC_MEDIA_CDN_BASE_URL ||
    ''
  ).trim();

  // S3-compatible storage (e.g. Cloudflare R2) — same S3_ENDPOINT the backend presigns against.
  // The browser PUTs uploads straight to it, so connect-src must allow its origin.
  const storageEndpoint = (process.env.S3_ENDPOINT || process.env.NEXT_PUBLIC_S3_ENDPOINT || '').trim();

  const mediaHosts = new Set<string>(['https://*.amazonaws.com']);
  if (bucket) {
    mediaHosts.add(`https://${bucket}.s3.${region}.amazonaws.com`);
    mediaHosts.add(`https://${bucket}.s3.amazonaws.com`);
  }
  if (storageEndpoint) {
    try {
      mediaHosts.add(new URL(storageEndpoint).origin);
    } catch {
      /* ignore invalid */
    }
  }
  if (catalogBase) {
    try {
      mediaHosts.add(new URL(catalogBase).origin);
    } catch {
      /* ignore invalid */
    }
  }
  if (mediaCdnBase) {
    try {
      mediaHosts.add(new URL(mediaCdnBase).origin);
    } catch {
      /* ignore invalid */
    }
  }

  const media = [...mediaHosts].join(' ');

  // CloudFront domain fronting the backend for the WebSocket handshake (Amplify itself can't
  // proxy a WS Upgrade) — connect-src must explicitly allow it or the browser silently blocks
  // the connection before it ever hits the network (no entry in DevTools, just a CSP violation
  // in the console). Confirmed live: browsers do NOT treat an https:// source as covering
  // wss:// here despite what the Fetch spec's scheme-upgrade note suggests — list both explicitly.
  const wsHost = process.env.NEXT_PUBLIC_WS_HOST?.trim();
  // A plain-http local stand (scripts/e2e/stack.sh) dials ws://, which wss:// does not cover —
  // allowed for a localhost host only, never a real one.
  const wsLocal = wsHost && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(wsHost) ? ` ws://${wsHost}` : '';
  const wsConnectHost = wsHost ? `https://${wsHost} wss://${wsHost}${wsLocal}` : '';

  // Only widen the CSP for Google Analytics when it's actually configured.
  const gaEnabled = !!process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  const gaScriptHosts = gaEnabled ? 'https://www.googletagmanager.com' : '';
  const gaConnectHosts = gaEnabled
    ? 'https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com'
    : '';

  return [
    "default-src 'self'",
    // Next.js still emits some inline bootstrapping; drop unsafe-eval (prod only).
    `script-src 'self' 'unsafe-inline' ${gaScriptHosts}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${media}`,
    "font-src 'self' data:",
    // API is same-origin (/api proxy); S3 for direct PUT; WS via the CloudFront host above.
    `connect-src 'self' ${media} ${wsConnectHost} ${gaConnectHosts}`.trim(),
    `media-src 'self' blob: ${media}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
}

const nextConfig: NextConfig = {
  // The isolated e2e stand (scripts/e2e/stack.sh) runs a second dev server from this same app;
  // sharing .next with the real dev server crashes it, so it builds into its own folder.
  distDir: process.env.NEXT_DIST_DIR?.trim() || '.next',
  poweredByHeader: false,
  compress: true,
  transpilePackages: ['@cars/ui', '@cars/shared', '@cars/api-client', '@cars/types', '@cars/listing-form'],
  // Dev: put metadata in <head> synchronously — avoids hydration mismatch on the
  // streaming metadata wrapper (<div hidden><Suspense>) when extensions modify the DOM.
  htmlLimitedBots: isDev ? /.*/ : undefined,
  images: {
    // Dev media is served from Spring Boot :8080 — skip optimizer to avoid fetch issues
    unoptimized: isDev,
    formats: ['image/avif', 'image/webp'],
    // Card thumbs dominate catalog LCP — keep device sizes tight for faster variants
    deviceSizes: [384, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: 'https', hostname: '**.amazonaws.com', pathname: '/**' },
      // Media URLs are rewritten to this CDN host in prod (see V56 migration) — without this,
      // next/image rejects every listing/dealer photo whose URL already points here.
      { protocol: 'https', hostname: 'media.avtoline.az', pathname: '/**' },
      { protocol: 'http', hostname: 'localhost', port: '8080', pathname: '/media/files/**' },
      { protocol: 'http', hostname: '127.0.0.1', port: '8080', pathname: '/media/files/**' },
    ],
  },
  experimental: {
    optimizePackageImports: ['@cars/ui', '@cars/ui/icons', '@cars/ui/overlays', '@cars/shared'],
  },
  // Dev: root layout recompiles often (i18n dictionary). Default eval-source-map can
  // corrupt mid-fetch chunks → "Invalid or unexpected token" and dead clicks.
  // Next reverts a plain `config.devtool = …` assignment; lock via defineProperty.
  webpack: (config, { dev, isServer }) => {
    if (dev) {
      config.output = { ...config.output, chunkLoadTimeout: 120_000 };
      if (!isServer) {
        Object.defineProperty(config, 'devtool', {
          get: () => 'cheap-module-source-map',
          set: () => {},
          enumerable: true,
          configurable: true,
        });
      }
    }
    return config;
  },
  async redirects() {
    return [...azPathRedirects];
  },
  async rewrites() {
    const rewrites: { source: string; destination: string }[] = [...azPathRewrites];
    // Same-origin /api → Spring so HttpOnly ACCESS_TOKEN binds to the public host.
    // Next route handlers (e.g. /api/revalidate) take precedence over rewrites.
    // Dev: local Spring. Staging/prod without domain proxy: set API_PROXY_TARGET
    // (e.g. http://cars-backend-env....elasticbeanstalk.com — no trailing /api).
    const apiProxyTarget = (
      isDev
        ? process.env.API_PROXY_TARGET?.trim() || 'http://localhost:8080'
        : process.env.API_PROXY_TARGET?.trim() || ''
    ).replace(/\/$/, '');
    if (apiProxyTarget) {
      rewrites.push({
        source: '/api/:path*',
        destination: `${apiProxyTarget}/api/:path*`,
      });
    }
    return rewrites;
  },
  async headers() {
    // CSP only in production — Next.js webpack eval-source-map in dev is fragile under CSP.
    const securityHeaders = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=()',
      },
      ...(isDev
        ? []
        : [
            {
              key: 'Content-Security-Policy',
              value: buildProductionCsp(),
            },
          ]),
    ];

    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      {
        // the service worker must never be served from an HTTP cache, or a fixed worker would
        // reach visitors only when that cache expires (docs/PWA.md)
        source: '/sw.js',
        headers: [
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
          { key: 'Service-Worker-Allowed', value: '/' },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            // Never mark unhashed /_next/static/* as immutable in dev — stale layout.js
            // after recompile causes "Loading chunk app/layout failed (timeout)".
            value: isDev
              ? 'no-store, must-revalidate'
              : 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/(.*)\\.(ico|svg|jpg|jpeg|png|webp|avif|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: isDev
              ? 'no-store, must-revalidate'
              : 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
