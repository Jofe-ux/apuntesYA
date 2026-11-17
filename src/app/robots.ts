import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/mail";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/perfil", "/creditos", "/comprar", "/notificaciones", "/favoritos", "/mis-apuntes", "/bienvenida"],
      },
    ],
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
