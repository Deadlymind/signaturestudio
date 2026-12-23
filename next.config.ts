import type { NextConfig } from "next";

/** The app runs entirely in the browser: `next build` writes plain files to `out/` that any web server can deliver. */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
