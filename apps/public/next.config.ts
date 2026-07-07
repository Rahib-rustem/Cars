import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@cars/ui', '@cars/shared', '@cars/api-client', '@cars/types'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '*.amazonaws.com' },
      { protocol: 'https', hostname: 'cars-media-bucket.s3.*.amazonaws.com' },
    ],
  },
  experimental: {
    optimizePackageImports: ['@cars/ui'],
  },
};

export default nextConfig;
