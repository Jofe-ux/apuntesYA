import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthLayout } from "@/components/AuthLayout";
import { Alert } from "@/components/Alert";
import { LoginForm } from "@/components/forms";

export const metadata = { title: "Ingresar" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/");
  const sp = await searchParams;
  return (
    <AuthLayout>
      <div className="w-full space-y-4">
        {sp.clave === "ok" && <Alert ok="Contraseña actualizada. Ya puedes ingresar." />}
        <LoginForm />
      </div>
    </AuthLayout>
  );
}
