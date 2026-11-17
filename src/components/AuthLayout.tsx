import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { AuthShowcase } from "@/components/AuthShowcase";
import { ThemeToggle } from "@/components/ThemeToggle";

/** Pantalla dividida: marca e interacción a la izquierda (solo escritorio), formulario a la derecha. */
export async function AuthLayout({ children }: { children: React.ReactNode }) {
  const [notes, unis, subjects] = await Promise.all([
    db.note.count({ where: { status: "APPROVED" } }),
    db.university.count({ where: { approved: true } }),
    db.subject.count(),
  ]);
  const stats: [number, string][] = [
    [notes, "apuntes"],
    [unis, unis === 1 ? "universidad" : "universidades"],
    [subjects, "materias"],
  ];
  return (
    <div className="grid min-h-screen bg-canvas lg:grid-cols-[1.05fr_1fr]">
      <AuthShowcase stats={stats} />
      <div className="flex flex-col">
        <div className="flex items-center justify-between px-4 py-4 sm:px-8">
          <Link href="/" className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-ink-2 transition-colors hover:bg-hover hover:text-ink">
            <ArrowLeft className="size-4" aria-hidden /> Volver al inicio
          </Link>
          <ThemeToggle />
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 sm:px-8">
          <div className="enter w-full max-w-md">
            <Link href="/" className="mb-6 flex items-center gap-2.5 lg:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-sm.webp" alt="" width={40} height={40} className="size-10 rounded-xl" />
              <span className="text-xl font-bold tracking-tight">Apuntes<span className="text-brand">YA</span></span>
            </Link>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
