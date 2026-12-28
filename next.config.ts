import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // CLAUDE.md holds the agent instructions; stop `next dev` writing AGENTS.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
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
