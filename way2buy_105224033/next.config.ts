
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.BUILD_STANDALONE === "1"
    ? { output: "standalone" as const }
    : {}),
  outputFileTracingExcludes: {
    "*": [
      ".env",
      ".env.*",
      ".lab/**",
      "docs/**",
      "notes/**",
      "security/**",
      "tests/**",
      "e2e/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },

  experimental: {
    agentFeedback: true,
    agentUpgrade: "security",
  },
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
