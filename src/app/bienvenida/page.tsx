import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { pickerData } from "@/lib/careers";
import { saveOnboarding } from "@/actions/profile";
import { CareerPicker } from "@/components/CareerPicker";

export const metadata = { title: "Bienvenido" };

export default async function Welcome() {
  const me = await requireUser();
  const { universities, careers } = await pickerData();
  return (
    <div className="mx-auto max-w-md space-y-4">
      <div>
        <h1 className="text-2xl font-bold">¡Bienvenido, @{me.username}!</h1>
        <p className="mt-1 text-sm text-ink-2">Cuéntanos qué estudias y tu Inicio mostrará primero los apuntes de tu carrera. Puedes cambiarlo cuando quieras en tu perfil.</p>
      </div>
      <form action={saveOnboarding} className="card space-y-4 p-5">
        <CareerPicker universities={universities} careers={careers} />
        <button className="btn w-full">Continuar</button>
      </form>
      <p className="text-center text-sm"><Link href="/" className="text-ink-2 hover:underline">Ahora no, ir al Inicio</Link></p>
    </div>
  );
}
