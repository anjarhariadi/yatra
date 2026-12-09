import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // no `images` config on purpose: wallet images (user URLs) use <Image unoptimized>,
  // so /_next/image cannot be used to fetch arbitrary remote URLs
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  }
};

export default nextConfig;
