import type { NextConfig } from "next";

const isDevelopment = process.env.NODE_ENV === "development";

function cspSourceFromUrl(value: string | undefined): string | null {
  if (!value) return null;

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

const r2PublicOrigin = cspSourceFromUrl(process.env.R2_PUBLIC_URL);

const contentSecurityPolicy = [
  "default-src 'self'",
  [
    "script-src",
    "'self'",
    "'unsafe-inline'",
    ...(isDevelopment ? ["'unsafe-eval'"] : []),
    "https://va.vercel-scripts.com",
  ].join(" "),
  "style-src 'self' 'unsafe-inline'",
  [
    "img-src",
    "'self'",
    "data:",
    "blob:",
    "https://images.unsplash.com",
    "https://*.r2.dev",
    ...(r2PublicOrigin ? [r2PublicOrigin] : []),
  ].join(" "),
  "font-src 'self' data:",
  [
    "connect-src",
    "'self'",
    "blob:",
    "https://*.r2.dev",
    ...(r2PublicOrigin ? [r2PublicOrigin] : []),
    "https://vitals.vercel-insights.com",
    "https://*.vercel-insights.com",
    ...(isDevelopment ? ["ws:", "http://localhost:*", "http://127.0.0.1:*"] : []),
  ].join(" "),
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDevelopment ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
        pathname: "/**",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy,
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
