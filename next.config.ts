import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Allow tunnel domains and local network origins */
  allowedDevOrigins: [
    "unzip-dominoes-powwow.ngrok-free.dev",
    "*.ngrok-free.dev",
    "*.ngrok.app",
    "*.ngrok.io",
    "*.trycloudflare.com",
    "*.loca.lt",
    "192.168.227.201:3000",
  ],
  experimental: {
    serverActions: {
      allowedOrigins: [
        "unzip-dominoes-powwow.ngrok-free.dev",
        "*.ngrok-free.dev",
        "*.ngrok.app",
        "*.ngrok.io",
        "*.trycloudflare.com",
        "*.loca.lt",
        "192.168.227.201:3000",
        "localhost:3000",
      ],
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            // Narrow CSP that cannot break Next.js inline scripts or the YouTube embed:
            // no framing of this site, no plugins, no <base> hijack, forms only post to this site.
            key: "Content-Security-Policy",
            value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
          },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
            : []),
        ],
      },
      {
        // Admin pages: never indexed, never cached by browsers/proxies.
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/admin",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

export default nextConfig;

if (process.env.NODE_ENV === "development") {
  const dynamicImport = new Function("specifier", "return import(specifier)");
  dynamicImport("@opennextjs/cloudflare")
    .then((m: { initOpenNextCloudflareForDev: () => void }) => m.initOpenNextCloudflareForDev())
    .catch(() => {});
}
