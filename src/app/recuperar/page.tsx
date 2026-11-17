import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ForgotForm } from "@/components/forms";

export const metadata = { title: "Recuperar contraseña" };

export default async function Forgot() {
  if (await getCurrentUser()) redirect("/perfil");
  return (
    <div className="flex justify-center py-6">
      <ForgotForm />
    </div>
  );
}
