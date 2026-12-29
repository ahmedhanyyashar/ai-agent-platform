import { createMDX } from "fumadocs-mdx/next"
import type { NextConfig } from "next"

export const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Content-Security-Policy",
    value:
      "object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // lets another build, such as the end-to-end tests, use its own directory
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  typedRoutes: true,
  // the development badge covers the account button in a demo run
  devIndicators:
    process.env.DEMO_OPERATOR === "1" ? false : undefined,
  headers: () =>
    Promise.resolve([
      { source: "/:path*", headers: securityHeaders },
    ]),
}

export default createMDX()(nextConfig)
