import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@cars/ui', '@cars/shared', '@cars/api-client', '@cars/types'],
  // Dev: put metadata in <head> synchronously — avoids hydration mismatch on the
  // streaming metadata wrapper (<div hidden><Suspense>) when extensions modify the DOM.
  htmlLimitedBots: process.env.NODE_ENV === 'development' ? /.*/ : undefined,
  images: {
    // Dev media is served from Spring Boot :8080 — skip optimizer to avoid fetch issues
    unoptimized: process.env.NODE_ENV === 'development',
    remotePatterns: [
      { protocol: 'https', hostname: '**.amazonaws.com', pathname: '/**' },
      { protocol: 'http', hostname: 'localhost', port: '8080', pathname: '/media/files/**' },
      { protocol: 'http', hostname: '127.0.0.1', port: '8080', pathname: '/media/files/**' },
    ],
  },
  experimental: {
    optimizePackageImports: ['@cars/ui'],
  },
};

export default nextConfig;
