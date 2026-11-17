import type { NextConfig } from "next";

// Cabeceras que el navegador aplica a todas las páginas
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" }, // nadie puede incrustar el sitio (clickjacking); el visor PDF propio sí
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // CSP mínima y compatible con el script de tema; limita marcos, base y envío de formularios
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; form-action 'self'" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
    : []),
];

const nextConfig: NextConfig = {
  devIndicators: false, // sin el botón flotante "N" de Next en desarrollo
  poweredByHeader: false, // no anunciar la tecnología del servidor
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // Paquetes con binarios nativos: no se empaquetan, se cargan con require de Node
  serverExternalPackages: ["sharp", "@napi-rs/canvas", "pdfjs-dist"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: { bodySizeLimit: "50mb" },
  },
};

export default nextConfig;
