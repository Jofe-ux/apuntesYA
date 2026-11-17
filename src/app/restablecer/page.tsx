import Link from "next/link";
import { verifyToken } from "@/lib/tokens";
import { ResetForm } from "@/components/forms";

export const metadata = { title: "Restablecer contraseña" };

export default async function Reset({ searchParams }: PageProps<"/restablecer">) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  const valid = !!token && !!(await verifyToken("reset", token))?.uid;
  return (
    <div className="flex justify-center py-6">
      {valid ? (
        <ResetForm token={token} />
      ) : (
        <div className="card w-full max-w-sm space-y-3 p-6 text-center">
          <h1 className="text-xl font-bold">Enlace no válido</h1>
          <p className="text-sm text-ink-2">El enlace venció o ya se usó. Pide uno nuevo.</p>
          <Link href="/recuperar" className="btn">Pedir otro enlace</Link>
        </div>
      )}
    </div>
  );
}
