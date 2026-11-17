"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BrainCircuit,
  CalendarClock,
  CreditCard,
  FileText,
  FolderTree,
  Flag,
  Landmark,
  Mail,
  LayoutDashboard,
  MessageSquarePlus,
  Scale,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

type Item = { href: string; label: string; icon: LucideIcon; hue: number; admin: boolean; desc: string };

export const ADMIN_ITEMS: Item[] = [
  { href: "/admin", label: "Resumen", icon: LayoutDashboard, hue: 255, admin: false, desc: "Estado general de la plataforma de un vistazo." },
  { href: "/admin/apuntes", label: "Apuntes", icon: FileText, hue: 230, admin: false, desc: "Revisa, aprueba, destaca o rechaza los apuntes." },
  { href: "/admin/reportes", label: "Reportes", icon: Flag, hue: 25, admin: false, desc: "Denuncias de la comunidad pendientes de resolver." },
  { href: "/admin/examenes", label: "Exámenes", icon: CalendarClock, hue: 330, admin: false, desc: "Fechas de exámenes sugeridas por estudiantes." },
  { href: "/admin/sugerencias", label: "Sugerencias", icon: MessageSquarePlus, hue: 95, admin: true, desc: "Ideas y errores que reportan los usuarios, con respuesta directa." },
  { href: "/admin/pagos", label: "Pagos", icon: CreditCard, hue: 150, admin: true, desc: "Comprobantes por verificar contra tu extracto bancario." },
  { href: "/admin/metodos-pago", label: "Cobros", icon: Landmark, hue: 170, admin: true, desc: "QR y datos de tu cuenta bancaria para que los estudiantes paguen." },
  { href: "/admin/ia", label: "IA", icon: BrainCircuit, hue: 200, admin: true, desc: "Motores, cupos, planes y créditos de inteligencia artificial." },
  { href: "/admin/correo", label: "Correo", icon: Mail, hue: 215, admin: true, desc: "Estado del envío de correos de verificación y prueba de envío." },
  { href: "/admin/legal", label: "Legal", icon: Scale, hue: 280, admin: true, desc: "Términos, privacidad y datos de contacto." },
  { href: "/admin/catalogo", label: "Catálogo", icon: FolderTree, hue: 60, admin: true, desc: "Universidades, facultades, carreras y materias." },
  { href: "/admin/usuarios", label: "Usuarios", icon: Users, hue: 175, admin: true, desc: "Roles, créditos de IA y estado de las cuentas." },
  { href: "/admin/ganancias", label: "Ventas y ganancias", icon: Wallet, hue: 130, admin: true, desc: "Ingresos, reparto con autores y retiros." },
];

function activeItem(path: string) {
  // La ruta más larga que coincida (para que /admin no gane a /admin/pagos)
  return [...ADMIN_ITEMS].sort((a, b) => b.href.length - a.href.length).find((i) => path === i.href || path.startsWith(i.href + "/"));
}

/** Contenedor del panel: menú con color por sección y cabecera que indica en qué módulo estás. */
export function AdminShell({ isAdmin, children }: { isAdmin: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const cur = activeItem(path) ?? ADMIN_ITEMS[0];
  const Cur = cur.icon;
  return (
    <div className="space-y-5">
      <nav aria-label="Administración" className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        <ul className="flex min-w-max gap-1.5 rounded-2xl border border-line bg-surface p-1.5 shadow-card sm:min-w-0 sm:flex-wrap">
          {ADMIN_ITEMS.filter((i) => !i.admin || isAdmin).map((i) => {
            const on = i.href === cur.href;
            const Icon = i.icon;
            return (
              <li key={i.href}>
                <Link
                  href={i.href}
                  aria-current={on ? "page" : undefined}
                  style={{ ["--h" as string]: i.hue }}
                  className={`tone flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-150 ${
                    on ? "tone-soft tone-ring font-semibold" : "text-ink-2 hover:-translate-y-px tone-soft-hover"
                  }`}
                >
                  <Icon className="size-4" aria-hidden />
                  {i.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <header style={{ ["--h" as string]: cur.hue }} className="tone tone-soft tone-ring flex items-center gap-4 rounded-2xl p-4 sm:p-5">
        <span className="tone-solid flex size-12 shrink-0 items-center justify-center rounded-xl shadow-card">
          <Cur className="size-6" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide opacity-80">Panel de administración</p>
          <p className="truncate text-xl font-bold text-ink">{cur.label}</p>
          <p className="text-sm text-ink-2">{cur.desc}</p>
        </div>
        <BarChart3 className="ml-auto hidden size-16 shrink-0 opacity-15 sm:block" aria-hidden />
      </header>

      <div key={cur.href} className="enter space-y-6" style={{ ["--h" as string]: cur.hue }}>{children}</div>
    </div>
  );
}
