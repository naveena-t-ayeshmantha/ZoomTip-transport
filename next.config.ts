import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Uploaded files in public/uploads are served statically in development.
  // When you switch STORAGE_DRIVER to s3/cloudinary, add the CDN host here.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "**.amazonaws.com" },
    ],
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
