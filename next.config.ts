import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The Hedera SDK uses gRPC and Node APIs; load it with native require instead of bundling.
  serverExternalPackages: ["@hiero-ledger/sdk", "@grpc/grpc-js", "@bloxchain/sdk"],
  // Read at runtime from data/ (the Bloxchain results seed the remote copy on Vercel).
  outputFileTracingIncludes: {
    "/**": ["./data/bloxchain.json"],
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
