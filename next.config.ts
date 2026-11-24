import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Serve every image in its ORIGINAL uploaded form (no WebP/AVIF re-encoding),
    // and allow runtime uploads under /uploads to render via next/image.
    unoptimized: true,
  },
};

export default nextConfig;
