import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
    localPatterns: [
      {
        pathname: "/api/files/**",
      },
    ],
  },
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  }
};

export default nextConfig;
