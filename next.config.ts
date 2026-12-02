import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // better-sqlite3 is a native addon: it must load from node_modules, not the bundler.
  serverExternalPackages: ['better-sqlite3'],
};

export default nextConfig;
