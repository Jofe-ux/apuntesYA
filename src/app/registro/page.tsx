import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthLayout } from "@/components/AuthLayout";
import { RegisterForm } from "@/components/forms";

export const metadata = { title: "Crear cuenta" };

export default async function RegisterPage() {
  if (await getCurrentUser()) redirect("/");
  return (
    <AuthLayout>
      <RegisterForm />
    </AuthLayout>
  );
}
