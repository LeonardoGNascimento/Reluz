import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build para Docker (Dokploy): gera .next/standalone com um server.js e só as dependências usadas.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
