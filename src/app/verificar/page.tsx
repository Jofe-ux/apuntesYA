import Link from "next/link";
import { CheckCircle2, XCircle } from "lucide-react";
import { db } from "@/lib/db";
import { verifyToken } from "@/lib/tokens";

export const metadata = { title: "Verificar correo" };

export default async function VerifyEmail({ searchParams }: PageProps<"/verificar">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  const data = token ? await verifyToken("verify", token) : null;

  let ok = false;
  if (data?.uid && data.email) {
    // El token va ligado al correo exacto: si el usuario lo cambió después, no sirve
    const res = await db.user.updateMany({ where: { id: data.uid, email: data.email }, data: { emailVerifiedAt: new Date() } });
    ok = res.count > 0;
  }
  const Icon = ok ? CheckCircle2 : XCircle;
  return (
    <div className="mx-auto max-w-md py-10">
      <div className="card flex flex-col items-center gap-3 p-8 text-center">
        <Icon className={`size-12 ${ok ? "text-good" : "text-bad"}`} aria-hidden />
        <h1 className="text-xl font-bold">{ok ? "¡Correo verificado!" : "Enlace no válido"}</h1>
        <p className="text-sm text-ink-2">
          {ok
            ? "Ya puedes recibir avisos por correo y recuperar tu contraseña."
            : "El enlace venció o el correo cambió. Pide uno nuevo desde tu perfil."}
        </p>
        <Link href={ok ? "/perfil" : "/login"} className="btn mt-2">{ok ? "Ir a mi perfil" : "Ingresar"}</Link>
      </div>
    </div>
  );
}
