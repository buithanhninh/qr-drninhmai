import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === 'development';

// Content Security Policy.
// Scripts use 'unsafe-inline' instead of nonces: nonces force every page into dynamic
// rendering (no static prerender/ISR cache), and the root layout relies on small
// pre-paint inline scripts (theme, intro) plus Next's own inline bootstrap scripts.
// The policy still blocks third-party script origins, plugins, framing and <base> hijacking.
const contentSecurityPolicy = [
  "default-src 'self'",
  // Google Identity Services (sign-in button + token client) loads from accounts.google.com/gsi.
  // Cloudflare Web Analytics injects its beacon at the edge in production.
  // React needs 'unsafe-eval' in development only (error stack reconstruction).
  `script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client https://static.cloudflareinsights.com${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com/gsi/style",
  // QR codes, logos and vCard photos are data:/blob: URLs; avatars and logos may be any https image.
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  // html-to-image inlines https images and fonts with fetch(); Drive/Gmail uploads go to *.googleapis.com.
  "connect-src 'self' https: data: blob:",
  "media-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "frame-src https://accounts.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://accounts.google.com",
  "frame-ancestors 'none'",
  "manifest-src 'self'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // The event scanner needs the camera; everything else is switched off.
  {
    key: 'Permissions-Policy',
    value: 'camera=(self), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), magnetometer=(), gyroscope=(), accelerometer=(), browsing-topics=()',
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      // The web app manifest moved to app/manifest.ts; keep the old URL working for installed apps.
      { source: '/manifest.json', destination: '/manifest.webmanifest', permanent: true },
    ];
  },
  async rewrites() {
    const backendUrl = process.env.BACKEND_URL
      ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : 'http://backend:8080');
    return [
      {
        source: '/api/:path*',
        destination: `${backendUrl}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
