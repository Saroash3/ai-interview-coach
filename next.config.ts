import type { NextConfig } from 'next';

// We keep the classic Next.js rendering model (Cache Components OFF) on purpose:
// every page that reads the login cookie is simply rendered per request,
// which is easier to explain than "use cache" + Suspense rules.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // Native/Node-only packages used on the server.
  serverExternalPackages: ['mongoose', 'bcryptjs'],
};

export default nextConfig;
