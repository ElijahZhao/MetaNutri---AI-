import type { NextConfig } from 'next';
import path from 'node:path';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const isProduction = process.env.NODE_ENV === 'production';
const scriptSrc = isProduction
  ? "script-src 'self' 'unsafe-inline'"
  : "script-src 'self' 'unsafe-eval' 'unsafe-inline'";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  // Pin the Turbopack workspace root to this directory. A second lockfile
  // lives in the repo root (for husky), and without this Next infers the
  // wrong root and warns on every build.
  turbopack: {
    root: path.resolve(__dirname),
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              scriptSrc,
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com data:",
              "img-src 'self' data: blob: https:",
              `connect-src 'self' ${API_URL} ws:`,
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
              // NOTE: intentionally no `upgrade-insecure-requests`. It upgrades the
              // App Router's same-origin RSC fetches (plain http) to https, which
              // breaks client-side navigation whenever the app is served over HTTP
              // (local `next start`, e2e, self-hosted without TLS): the router gets
              // ERR_SSL_PROTOCOL_ERROR, falls back to a full browser navigation and
              // fixtures see ERR_ABORTED. HTTPS deployments rely on HSTS instead.
            ].join('; '),
          },
          ...(isProduction
            ? [
                {
                  key: 'Strict-Transport-Security',
                  value: 'max-age=31536000; includeSubDomains',
                },
              ]
            : []),
        ],
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${API_URL}/api/:path*`,
      },
      {
        // Proxied so the client can prewarm the backend from its own origin
        // (same-origin keeps it inside the CSP connect-src 'self'). The backend
        // health route lives at the root, not under /api.
        source: '/health',
        destination: `${API_URL}/health`,
      },
    ];
  },
};

export default nextConfig;
