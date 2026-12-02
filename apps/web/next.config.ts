import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // Keep development HMR output separate from production build artifacts.
  // This prevents stale Webpack chunks when switching between dev and build/start.
  distDir: isDevelopment ? ".next-dev" : ".next",
};

export default nextConfig;
