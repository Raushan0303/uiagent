import type { NextConfig } from "next";

/* /real-test is plain HTML too (public/real-test). Its server side is a Python function, api/realtest.py, which Vercel runs by itself. `next dev` cannot,
   so there it goes to a copy started by hand: python api/realtest.py */
const python = process.env.NODE_ENV === "development" ? [{ source: "/api/realtest", destination: "http://127.0.0.1:5328/api/realtest" }] : [];

/* The front page is public/meshloop: a sentence, a film in cut paper drawn live, and the code: plain HTML with no framework. Links that were given out
   for the old page (/architecture) open it too. The first version of the project is at /agentmesh-v1. */
const nextConfig: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: [
        ...["/", "/architecture", "/meshloop"].map((source) => ({ source, destination: "/meshloop/index.html" })),
        { source: "/real-test", destination: "/real-test/index.html" },
      ],
      afterFiles: python,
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
