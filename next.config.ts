import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'export',      // Ganz wichtig für GitHub Pages!
  images: {
    unoptimized: true,   // GitHub Pages unterstützt die Standard-Bildoptimierung nicht
  },
};

export default nextConfig;
