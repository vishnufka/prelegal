import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build to static files (out/) that the FastAPI backend serves.
  output: "export",
  // Emit login/index.html rather than login.html so /login/ resolves as a directory.
  trailingSlash: true,
};

export default nextConfig;
