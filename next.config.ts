import type { NextConfig } from "next";

/* The front page is public/meshloop: a film moved by scrolling, plain HTML with no framework. Links that were given out
   for the old page (/architecture) open it too. The first version of the project is at /agentmesh-v1. */
const nextConfig: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: ["/", "/architecture", "/meshloop"].map((source) => ({ source, destination: "/meshloop/index.html" })),
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      ...["f", "fonts"].map((d) => ({ source: `/meshloop/${d}/:path*`, headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] })),
      { source: "/meshloop/w/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
    ];
  },
};

export default nextConfig;
