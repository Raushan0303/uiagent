import type { NextConfig } from "next";

/* The front page is public/meshloop: a sentence, a film in cut paper drawn live, and the code: plain HTML with no framework. Links that were given out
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
      { source: "/meshloop/fonts/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }] },
    ];
  },
};

export default nextConfig;
