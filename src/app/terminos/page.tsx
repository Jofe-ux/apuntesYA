import { getLegal } from "@/lib/legal";
import { LegalDoc } from "@/components/LegalDoc";

export const metadata = { title: "Términos y Condiciones" };

export default async function Terms() {
  const l = await getLegal();
  return (
    <LegalDoc
      title="Términos y Condiciones"
      intro="Las reglas para usar la plataforma y compartir apuntes."
      date={l.date}
      blocks={l.terms}
      other={{ href: "/privacidad", label: "Política de Privacidad" }}
    />
  );
}
