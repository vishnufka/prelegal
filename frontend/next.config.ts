import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

export default function nextConfig(phase: string): NextConfig {
  // `next dev` forwards API calls to the backend on :8000. Production builds are a
  // static export (out/) served by FastAPI itself, where rewrites aren't supported.
  if (phase === PHASE_DEVELOPMENT_SERVER) {
    return {
      trailingSlash: true,
      // Otherwise /api/chat is redirected to /api/chat/ before the rewrite proxies it.
      skipTrailingSlashRedirect: true,
      rewrites: async () => [{ source: "/api/:path*", destination: "http://localhost:8000/api/:path*" }],
    };
  }
  return {
    output: "export",
    // Emit login/index.html rather than login.html so /login/ resolves as a directory.
    trailingSlash: true,
  };
}
