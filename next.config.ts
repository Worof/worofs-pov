import type { NextConfig } from "next";

const media = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL("/storage/v1/object/public/media/**", process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { formats: ["image/avif", "image/webp"], qualities: [75, 90], remotePatterns: media ? [media] : [], dangerouslyAllowLocalIP: media?.hostname === "localhost" },
  // English has no prefix in its address. Behind it, both languages are the same pages.
  redirects: async () => [{ source: "/en", destination: "/", permanent: true }, { source: "/en/:path*", destination: "/:path*", permanent: true }],
  rewrites: async () => ({ beforeFiles: [], afterFiles: [{ source: "/", destination: "/en" }, { source: "/:path((?!ar(?:/|$)|en(?:/|$)|_next/|api/).+)", destination: "/en/:path" }], fallback: [] }),
  headers: async () => [
    { source: "/(.*)", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" }] },
    { source: "/studio", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
  ],
};

export default config;
