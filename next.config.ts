import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  async redirects() {
    // /join (the alpha's public sign-up form) is gone now that ThaliLens
    // is a self-serve portfolio demo — anyone who still has the old link
    // lands on the new landing page instead.
    return [{ source: "/join", destination: "/", permanent: true }, { source: "/join/:path*", destination: "/", permanent: true }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
