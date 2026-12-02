import type { NextConfig } from "next";

// server.ts runs Next.js inside an Express server: Express answers /api/*,
// and Next.js renders every page.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't tell every visitor which framework runs the site.
  poweredByHeader: false,
  // The repo root has its own package-lock.json (the static site), so tell
  // Turbopack this folder is the project. npm scripts always run from here.
  turbopack: { root: process.cwd() },
};

export default nextConfig;
