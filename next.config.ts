import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: { position: "bottom-right" },
  allowedDevOrigins: ["192.168.1.3", "localhost"],
};

export default nextConfig;
