import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Everything in this app is live event data (scores, votes, check-ins),
  // so pages render per request rather than using Cache Components.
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
