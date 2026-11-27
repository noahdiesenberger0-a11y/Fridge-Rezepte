import type { NextConfig } from "next";

// Cache Components is intentionally off: almost every page is user-specific
// and reads the Supabase session cookie, so request-time rendering is simpler.
const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.openfoodfacts.org" }],
  },
};

export default nextConfig;
