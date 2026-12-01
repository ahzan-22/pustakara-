import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Sampul buku Google Books memakai domain regional (books.google.co.id, dst),
    // dan bisa masih http:// untuk data lama di database.
    // Open Library covers dipakai untuk data sampul statis di halaman beranda.
    remotePatterns: [
      { hostname: "*.google.*" },
      { hostname: "placehold.co" },
      { protocol: "https", hostname: "covers.openlibrary.org" },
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
