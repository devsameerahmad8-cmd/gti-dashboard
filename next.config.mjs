/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    const media = [
      { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
    ];
    // Security headers (audit F8/F16). CSP starts in report-only mode so
    // nothing can break visually; enforce it after checking the browser
    // console on the live site shows no violations. frame-ancestors in
    // report-only CSP does not block framing yet, so X-Frame-Options
    // SAMEORIGIN is enforced now (the app is never framed by others;
    // the verification print iframe is same-origin and unaffected).
    const security = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=(), payment=()',
      },
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=63072000; includeSubDomains',
      },
      {
        key: 'Content-Security-Policy-Report-Only',
        value: [
          "default-src 'self'",
          "script-src 'self' 'unsafe-inline'",
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data: blob:",
          "font-src 'self' data:",
          "media-src 'self'",
          "connect-src 'self'",
          "form-action 'self'",
          "frame-ancestors 'self'",
          "base-uri 'self'",
          "object-src 'none'",
        ].join('; '),
      },
    ];
    return [
      { source: '/:path*', headers: security },
      { source: '/card-logos/:path*', headers: media },
      { source: '/icons/:path*', headers: media },
    ];
  },
};
export default nextConfig;
