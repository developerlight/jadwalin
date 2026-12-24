import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Instrumentation is stable in Next.js 15+, no experimental flag needed
  output: "standalone",
};

export default nextConfig;
