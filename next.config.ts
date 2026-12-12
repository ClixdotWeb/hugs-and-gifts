import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Hide the on-screen Next.js dev badge ("N", "Cache disabled" …). Errors still show in development.
  devIndicators: false,
  // site images are served from Cloudinary once synced (npm run cloudinary:sync); see src/lib/cloudinary-loader.ts
  images: {
    loader: "custom",
    loaderFile: "./src/lib/cloudinary-loader.ts",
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
