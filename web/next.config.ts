import type { NextConfig } from "next";
// Static export. NEXT_PUBLIC_BASE_PATH is "/mintlog" for the project-page preview and "" once a custom domain is set.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || "";
const nextConfig: NextConfig = { output: "export", trailingSlash: true, images: { unoptimized: true }, reactStrictMode: true, poweredByHeader: false, basePath: BASE, assetPrefix: BASE || undefined };
export default nextConfig;
