import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cookie + DB session app — request-time rendering, not Cache Components.
  serverExternalPackages: ["@electric-sql/pglite", "pg", "web-push"],
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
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
