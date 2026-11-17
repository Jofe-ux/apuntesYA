// Política de contraseñas: largo suficiente, tope de bcrypt y rechazo de claves típicas.
const COMMON = new Set([
  "12345678", "123456789", "1234567890", "password", "password1", "qwertyui", "qwerty123", "11111111",
  "abc12345", "contraseña", "contrasena", "admin123", "admin12345", "iloveyou", "12341234", "00000000",
  "bolivia123", "upsa1234", "apuntesya", "estudiante", "universidad", "letmein123", "passw0rd",
]);

export const RESERVED_USERNAMES = new Set([
  "admin", "administrador", "administrator", "root", "soporte", "support", "moderador", "moderator",
  "apuntesya", "sistema", "system", "staff", "ayuda", "help", "info", "contacto", "null", "undefined",
]);

export function checkPassword(pw: string, ctx: { username?: string; email?: string } = {}): string | null {
  if (pw.length < 8) return "La contraseña necesita al menos 8 caracteres";
  // bcrypt solo usa los primeros 72 bytes: más largo no aporta y confunde
  if (new TextEncoder().encode(pw).length > 72) return "La contraseña admite hasta 72 caracteres";
  if (COMMON.has(pw.toLowerCase())) return "Esa contraseña es demasiado común. Elige otra";
  if (/^(.)\1+$/.test(pw)) return "Evita repetir el mismo carácter";
  const lower = pw.toLowerCase();
  if (ctx.username && ctx.username.length >= 3 && lower.includes(ctx.username.toLowerCase()))
    return "La contraseña no debe contener tu nombre de usuario";
  const local = ctx.email?.split("@")[0];
  if (local && local.length >= 4 && lower.includes(local.toLowerCase())) return "La contraseña no debe contener tu correo";
  return null;
}
