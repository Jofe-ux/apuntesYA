import { getLegal } from "@/lib/legal";
import { LegalDoc } from "@/components/LegalDoc";

export const metadata = { title: "Política de Privacidad" };

export default async function Privacy() {
  const l = await getLegal();
  return (
    <LegalDoc
      title="Política de Privacidad"
      intro="Qué datos guardamos, para qué y cómo puedes controlarlos."
      date={l.date}
      blocks={l.privacy}
      other={{ href: "/terminos", label: "Términos y Condiciones" }}
    />
  );
}
