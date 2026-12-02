import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cookie + DB session app — request-time rendering, not Cache Components.
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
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
