import type { NextConfig } from "next";

const sandbox = process.env.TAPNOVA === "1";

const nextConfig: NextConfig = {
  // TAPNOVA: the temporary copy that scripts/tapnova builds, mounted under /api
  ...(sandbox ? { basePath: "/api", distDir: "store", compress: false } : { output: "standalone" as const }),
  serverExternalPackages: ["@electric-sql/pglite"],
  // the stock sheet for the whole catalog is a few MB
  experimental: { serverActions: { bodySizeLimit: "8mb" } },
  images: {
    ...(sandbox && { loader: "custom" as const, loaderFile: "./scripts/tapnova/image-loader.ts" }),
    // Catalog images stay on Shopify's CDN and are resized there (see shopify-image.ts).
    remotePatterns: [{ protocol: "https", hostname: "cdn.shopify.com", pathname: "/s/files/**" }],
  },
  // The catalog is read from ./data at request time; ship it with the standalone server.
  outputFileTracingIncludes: {
    "/*": ["./data/**/*"],
  },
  // The development database holds orders and must never ship.
  outputFileTracingExcludes: {
    "/*": ["./.pglite/**/*"],
  },
};

export default nextConfig;
