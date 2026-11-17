"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  MessageSquarePlus,
  Bell,
  CalendarDays,
  Compass,
  FolderOpen,
  HandHelping,
  FileText,
  Heart,
  Home,
  Landmark,
  Menu,
  ShieldCheck,
  Sparkles,
  Trophy,
  Upload,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { Avatar } from "./Avatar";
import { logout } from "@/actions/auth";

export type ShellUser = { username: string; hasAvatar: boolean; role: string } | null;

const MAIN = [
  { href: "/", hue: 250, label: "Inicio", icon: Home },
  { href: "/explorar", hue: 200, label: "Explorar", icon: Compass },
  { href: "/universidades", hue: 160, label: "Universidades", icon: Landmark },
  { href: "/autores", hue: 75, label: "Autores", icon: Trophy },
  { href: "/pedidos", hue: 25, label: "Pedidos", icon: HandHelping },
  { href: "/calendario", hue: 330, label: "Calendario", icon: CalendarDays },
];

function NavLink({ href, label, icon: Icon, active, hue = 250 }: { href: string; label: string; icon: typeof Home; active: boolean; hue?: number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      style={{ ["--h" as string]: hue }}
      className={`tone group flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-all duration-150 ${
        active ? "tone-soft tone-ring font-semibold" : "text-ink-2 hover:translate-x-0.5 hover:bg-hover hover:text-ink"
      }`}
    >
      <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors ${active ? "tone-solid" : "bg-subtle group-hover:bg-brand-soft group-hover:text-brand-ink"}`}>
        <Icon className="size-[17px]" aria-hidden />
      </span>
      {label}
    </Link>
  );
}

export function AppShell({
  user,
  salesEnabled,
  unread = 0,
  ai = null,
  children,
}: {
  user: ShellUser;
  salesEnabled: boolean;
  unread?: number;
  // Cupo de IA de hoy (null si la IA está apagada o no hay sesión)
  ai?: { freeLeft: number; dailyFree: number; credits: number } | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // El menú móvil queda abierto solo en la ruta donde se abrió: al navegar se cierra
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const setOpen = (v: boolean) => setOpenAt(v ? pathname : null);

  // Escape cierra el menú móvil
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenAt(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const staff = user?.role === "ADMIN" || user?.role === "MODERATOR";
  const mine = user
    ? [
        { href: "/favoritos", hue: 10, label: "Favoritos", icon: Heart },
        { href: "/colecciones", hue: 140, label: "Colecciones", icon: FolderOpen },
        ...(ai ? [{ href: "/creditos", hue: 290, label: "IA y créditos", icon: Sparkles }] : []),
        { href: "/mis-apuntes", hue: 220, label: "Mis apuntes", icon: FileText },
        { href: "/sugerencias", hue: 95, label: "Sugerencias", icon: MessageSquarePlus },
        { href: "/perfil", hue: 190, label: "Mi perfil", icon: UserRound },
        ...(salesEnabled ? [{ href: "/perfil/billetera", hue: 150, label: "Billetera", icon: Wallet }] : []),
      ]
    : [];

  const isActive = (href: string) =>
    // "/" y "/perfil" son exactos: /perfil/billetera tiene su propio ítem en el menú
    href === "/" || href === "/perfil" ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  const sidebar = (
    <div className="flex h-full flex-col gap-5 p-4">
      <Link href="/" className="flex items-center gap-2.5 px-1 py-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-sm.webp" alt="" width={36} height={36} className="size-9 rounded-lg" />
        <span className="text-lg font-bold tracking-tight">
          Apuntes<span className="text-brand">YA</span>
        </span>
      </Link>

      <Link href={user ? "/subir" : "/login"} className="btn w-full">
        <Upload className="size-4" aria-hidden /> Subir apunte
      </Link>

      <nav aria-label="Principal" className="space-y-1">
        {MAIN.map((l) => <NavLink key={l.href} {...l} active={isActive(l.href)} />)}
      </nav>

      {mine.length > 0 && (
        <nav aria-label="Mi cuenta" className="space-y-1 border-t border-line pt-4">
          <p className="px-3 pb-1 text-xs font-medium text-ink-3">Mi cuenta</p>
          {mine.map((l) => <NavLink key={l.href} {...l} active={isActive(l.href)} />)}
        </nav>
      )}

      {staff && (
        <nav aria-label="Administración" className="space-y-1 border-t border-line pt-4">
          <p className="px-3 pb-1 text-xs font-medium text-ink-3">Administración</p>
          <NavLink href="/admin" label="Panel admin" icon={ShieldCheck} active={isActive("/admin")} />
        </nav>
      )}

      <div className="mt-auto space-y-3 border-t border-line pt-4">
        {user ? (
          <div className="flex items-center gap-2">
            <Link href="/perfil" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-1 py-1 hover:bg-hover">
              <Avatar username={user.username} hasAvatar={user.hasAvatar} size={32} />
              <span className="truncate text-sm font-medium">{user.username}</span>
            </Link>
            <form action={logout}>
              <button type="submit" className="btn-ghost !min-h-8 !px-2.5 !py-1 text-xs">Salir</button>
            </form>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Link href="/registro" className="btn w-full">Crear cuenta</Link>
            <Link href="/login" className="btn-ghost w-full">Ingresar</Link>
          </div>
        )}
      </div>
    </div>
  );

  // Visitantes en la portada: la página de presentación trae su propia cabecera y pie
  if (!user && (pathname === "/" || pathname === "/login" || pathname === "/registro")) return <>{children}</>;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16.5rem_1fr]">
      {/* Barra lateral fija en escritorio */}
      <aside className="sticky top-0 hidden h-screen overflow-y-auto border-r border-line bg-surface lg:block">
        {sidebar}
      </aside>

      {/* Menú móvil */}
      <div
        className={`fixed inset-0 z-40 lg:hidden ${open ? "" : "pointer-events-none"}`}
        aria-hidden={!open}
      >
        <button
          type="button"
          tabIndex={open ? 0 : -1}
          aria-label="Cerrar menú"
          onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-ink/40 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          className={`absolute inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto bg-surface shadow-pop transition-transform duration-200 ease-out ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar menú"
            className="absolute right-3 top-4 inline-flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-hover"
          >
            <X className="size-5" aria-hidden />
          </button>
          {sidebar}
        </aside>
      </div>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-line bg-surface/90 px-3 py-2.5 backdrop-blur sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Abrir menú"
            className="inline-flex size-9 items-center justify-center rounded-lg text-ink-2 hover:bg-hover lg:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </button>
          <Link href="/" className="mr-1 text-base font-bold tracking-tight lg:hidden">
            Apuntes<span className="text-brand">YA</span>
          </Link>
          <div className="flex-1" />
          {ai && (
            <Link
              href="/creditos"
              title="Consultas de IA que te quedan hoy"
              aria-label={`IA: ${ai.freeLeft} de ${ai.dailyFree} consultas hoy${ai.credits ? `, ${ai.credits} créditos` : ""}`}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors ${
                ai.freeLeft === 0 && ai.credits === 0 ? "bg-warn-soft text-warn-ink" : "bg-brand-soft text-brand-ink hover:bg-hover"
              }`}
            >
              <Sparkles className="size-4" aria-hidden />
              <span className="tabular-nums">{ai.freeLeft}/{ai.dailyFree}</span>
              {ai.credits > 0 && <span className="hidden text-xs opacity-80 sm:inline">+{ai.credits}</span>}
            </Link>
          )}
          {user && (
            <Link
              href="/notificaciones"
              aria-label={unread ? `Notificaciones: ${unread} sin leer` : "Notificaciones"}
              className="relative inline-flex size-9 items-center justify-center rounded-lg text-ink-2 transition-colors hover:bg-hover hover:text-ink"
            >
              <Bell className="size-[18px]" aria-hidden />
              {unread > 0 && (
                <span className="absolute right-0.5 top-0.5 flex min-w-4 items-center justify-center rounded-full bg-bad px-1 text-[10px] font-bold leading-4 text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
          )}
          <ThemeToggle />
          {!user && (
            <Link href="/login" className="btn !hidden sm:!inline-flex">Ingresar</Link>
          )}
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">{children}</main>
        <footer className="border-t border-line px-6 py-6 text-center text-xs text-ink-3">
          <span>ApuntesYA · Hecho por y para estudiantes de Bolivia</span>
          <span className="mt-1 block">
            <Link href="/ayuda" className="hover:text-ink hover:underline">Ayuda</Link>
            {" · "}
            <Link href="/sugerencias" className="hover:text-ink hover:underline">Sugerencias</Link>
            {" · "}
            <Link href="/terminos" className="hover:text-ink hover:underline">Términos y Condiciones</Link>
            {" · "}
            <Link href="/privacidad" className="hover:text-ink hover:underline">Política de Privacidad</Link>
          </span>
        </footer>
      </div>
    </div>
  );
}
