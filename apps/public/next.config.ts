import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  transpilePackages: ['@cars/ui', '@cars/shared', '@cars/api-client', '@cars/types'],
  // Dev: put metadata in <head> synchronously — avoids hydration mismatch on the
  // streaming metadata wrapper (<div hidden><Suspense>) when extensions modify the DOM.
  htmlLimitedBots: process.env.NODE_ENV === 'development' ? /.*/ : undefined,
  images: {
    // Dev media is served from Spring Boot :8080 — skip optimizer to avoid fetch issues
    unoptimized: process.env.NODE_ENV === 'development',
    formats: ['image/avif', 'image/webp'],
    // Card thumbs dominate catalog LCP — keep device sizes tight for faster variants
    deviceSizes: [384, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: 'https', hostname: '**.amazonaws.com', pathname: '/**' },
      { protocol: 'http', hostname: 'localhost', port: '8080', pathname: '/media/files/**' },
      { protocol: 'http', hostname: '127.0.0.1', port: '8080', pathname: '/media/files/**' },
    ],
  },
  experimental: {
    optimizePackageImports: ['@cars/ui', '@cars/ui/icons', '@cars/ui/overlays', '@cars/shared'],
  },
  async headers() {
    return [
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/(.*)\\.(ico|svg|jpg|jpeg|png|webp|avif|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
