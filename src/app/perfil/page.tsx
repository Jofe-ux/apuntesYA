import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getLegal } from "@/lib/legal";
import { pickerData } from "@/lib/careers";
import { acceptTerms } from "@/actions/profile";
import { uploadStreak } from "@/lib/badges";
import { BadgeGrid } from "@/components/Badges";
import { Flame } from "lucide-react";
import { EmailStatus, ProfileForm, SecurityForm } from "@/components/forms";

export const metadata = { title: "Mi perfil" };

export default async function ProfilePage() {
  const me = await requireUser();
  const legal = await getLegal();
  const { salesEnabled } = await getSettings();
  const [badges, streak] = await Promise.all([db.userBadge.findMany({ where: { userId: me.id } }), uploadStreak(me.id)]);
  const [user, { universities, careers }] = await Promise.all([db.user.findUniqueOrThrow({ where: { id: me.id } }), pickerData(me.id)]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Mi perfil</h1>
        <div className="flex gap-2">
          <Link href="/mis-apuntes" className="btn-ghost">Mis apuntes</Link>
          {salesEnabled && <Link href="/perfil/billetera" className="btn-ghost">Billetera y compras</Link>}
        </div>
      </div>
      {(!user.termsAcceptedAt || user.termsVersion !== legal.version) && (
        <form action={acceptTerms} className="card flex flex-wrap items-center justify-between gap-3 border-brand p-4">
          <p className="min-w-0 flex-1 text-sm">
            {user.termsAcceptedAt ? "Actualizamos nuestros textos legales." : "Aún no aceptaste nuestros textos legales."} Léelos:{" "}
            <Link href="/terminos" className="font-medium text-brand-ink hover:underline">Términos y Condiciones</Link> y{" "}
            <Link href="/privacidad" className="font-medium text-brand-ink hover:underline">Política de Privacidad</Link>.
          </p>
          <button className="btn">Acepto</button>
        </form>
      )}
      <ProfileForm user={{ ...user, hasAvatar: !!user.avatar }} universities={universities} careers={careers} />
      <section className="card space-y-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Mis insignias</h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-subtle px-3 py-1 text-sm">
            <Flame className={`size-4 ${streak > 0 ? "text-warn" : "text-ink-3"}`} aria-hidden />
            Racha: <strong>{streak}</strong> {streak === 1 ? "semana" : "semanas"}
          </span>
        </div>
        <BadgeGrid earned={badges.map((b) => b.code)} showLocked />
      </section>

      <EmailStatus email={user.email} verified={!!user.emailVerifiedAt} />

      <SecurityForm />


    </div>
  );
}
