import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { RegisterSw } from "@/components/RegisterSw";
import { AppShell } from "@/components/AppShell";
import { db } from "@/lib/db";
import { aiNotices, availableProviders, getAiStatus } from "@/lib/ai-quota";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL((process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "")),
  applicationName: "ApuntesYA",
  appleWebApp: { capable: true, title: "ApuntesYA", statusBarStyle: "default" },
  openGraph: { siteName: "ApuntesYA", locale: "es_BO", type: "website", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "ApuntesYA" }] },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
  title: { default: "ApuntesYA — Apuntes universitarios de Bolivia", template: "%s · ApuntesYA" },
  description: "Encuentra y comparte apuntes por universidad, facultad, carrera y materia.",
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#2c58e8" }, { media: "(prefers-color-scheme: dark)", color: "#0f1220" }],
};

// Fija el tema antes del primer pintado para evitar el parpadeo claro→oscuro
const themeScript = `(function(){try{var t=localStorage.getItem('theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='light'}})()`;

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [user, settings] = await Promise.all([getCurrentUser(), getSettings()]);
  // Cupo de IA para la barra superior (solo con sesión y si hay algún motor disponible)
  const ai =
    user && settings.aiEnabled && (await availableProviders()).list.length > 0
      ? await getAiStatus(user.id).then(async (s) => {
          await aiNotices(user.id, s); // avisos dentro de la web: cupo agotado / plan por vencer
          return { freeLeft: s.freeLeft, dailyFree: s.dailyFree, credits: s.credits };
        })
      : null;
  const unread = user ? await db.notification.count({ where: { userId: user.id, read: false } }) : 0;
  return (
    <html lang="es" className={`${geistSans.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <RegisterSw />
        <AppShell
          user={user ? { username: user.username, hasAvatar: !!user.avatar, role: user.role } : null}
          salesEnabled={settings.salesEnabled}
          unread={unread}
          ai={ai}
        >
          {children}
        </AppShell>
        <WhatsAppFab number={(process.env.WHATSAPP_NUMBER ?? "59167582749").replace(/\D/g, "")} />
      </body>
    </html>
  );
}
