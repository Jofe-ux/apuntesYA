import "server-only";
import { appUrl, sendMail } from "./mail";
import { renderMail } from "./mail-template";
import { signToken } from "./tokens";

type U = { id: string; email: string; username: string };

/** Enlace para confirmar que el correo es del usuario (48 h). Ligado al correo exacto. */
export async function sendVerificationEmail(u: U) {
  const token = await signToken("verify", { uid: u.id, email: u.email }, "48h");
  const url = `${appUrl()}/verificar?token=${token}`;
  const { html, text } = renderMail({
    heading: `Confirma tu correo, @${u.username}`,
    paragraphs: [
      "Para recibir avisos de tus apuntes y poder recuperar tu contraseña, confirma que este correo es tuyo.",
      "El enlace vence en 48 horas.",
    ],
    cta: { label: "Confirmar mi correo", url },
    footer: "Si no creaste una cuenta en ApuntesYA, ignora este mensaje.",
  });
  return sendMail({ to: u.email, subject: "Confirma tu correo en ApuntesYA", html, text });
}

/** Enlace de un solo uso (1 h) para elegir una contraseña nueva. `fp` = huella de la clave actual. */
export async function sendResetEmail(u: U, fp: string) {
  const token = await signToken("reset", { uid: u.id, fp }, "1h");
  const url = `${appUrl()}/restablecer?token=${token}`;
  const { html, text } = renderMail({
    heading: "Restablece tu contraseña",
    paragraphs: [
      `Recibimos una solicitud para cambiar la contraseña de @${u.username}.`,
      "El enlace vence en 1 hora y solo sirve una vez.",
    ],
    cta: { label: "Elegir nueva contraseña", url },
    footer: "Si no fuiste tú, ignora este mensaje: tu contraseña no cambiará.",
  });
  return sendMail({ to: u.email, subject: "Restablece tu contraseña de ApuntesYA", html, text });
}

