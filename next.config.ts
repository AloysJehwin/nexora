import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The Hedera SDK uses gRPC and Node APIs; load it with native require instead of bundling.
  serverExternalPackages: ["@hiero-ledger/sdk", "@grpc/grpc-js", "@bloxchain/sdk"],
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
