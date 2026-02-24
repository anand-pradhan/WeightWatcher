import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Native Node.js addons must not be bundled by webpack — require at runtime
  serverExternalPackages: ["better-sqlite3"],
};

export default nextConfig;
