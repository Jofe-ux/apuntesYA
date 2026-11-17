# ApuntesYA

Plataforma de apuntes universitarios para Bolivia (UPSA y otras universidades).
Stack: Next.js 16 · TypeScript · Tailwind · Prisma · PostgreSQL (Neon) · Cloudflare R2. Publicación: ver `DEPLOY.md`.

## Arrancar

```bash
npm install
npx prisma migrate dev     # crea la base de datos
npm run db:seed            # admin + catálogo de ejemplo de UPSA
npm run dev                # http://localhost:3000
```

Admin inicial: usuario `admin`, contraseña `Admin12345` (o `ADMIN_PASSWORD` en `.env` antes del seed).
**Cámbiala antes de publicar.** Cambia también `SESSION_SECRET` en `.env`.

## Interfaz

- Barra lateral con módulos (Inicio, Explorar, Universidades, Autores, Favoritos, Mis apuntes, Billetera) y buscador global; en móvil es un menú lateral.
- Modo claro/oscuro con el botón del encabezado; recuerda la elección y respeta la preferencia del sistema. Los colores son variables en `src/app/globals.css`.
- `/explorar` tiene panel de filtros (universidad → materia, tipo de archivo, precio) con etiquetas de filtros activos.

## Ventas (Fase 2)

- **Interruptor de ventas** en `/admin/ganancias` (apagado por defecto): apagado = todo gratis, sin precios ni compras en la web; encendido = precios, compras y billetera.

- El autor pone precio al subir (0 = gratis). Sin pagar solo se ve la miniatura de la primera página; los archivos devuelven 402.
- Pago por **QR bancario**: el comprador sube el comprobante, el admin lo verifica en `/admin/pagos` y confirma.
- Reparto (por defecto 70% autor / 30% plataforma), retiro mínimo, instrucciones y QR se configuran en `/admin/ganancias`. El reparto se fija al crear cada compra.
- Saldo del autor = ventas confirmadas − retiros pendientes o pagados. Billetera en `/perfil/billetera`.
- Dinero en centavos de Bs (enteros). Tras cambiar el esquema de Prisma **reinicia `npm run dev`**: el cliente viejo no conoce los campos nuevos.

## Estructura

| Ruta | Qué hace |
|---|---|
| `/` | Búsqueda, filtros en cascada, destacados, autores top |
| `/apuntes/[id]` | Detalle, vista previa del archivo principal, descargas |
| `/subir` | Subida de apuntes (varios archivos, orden, principal) |
| `/perfil`, `/usuarios/[username]` | Perfil privado / público |
| `/admin/*` | Resumen, moderación, reportes, catálogo, usuarios, ganancias (Fase 2) |

- `prisma/schema.prisma` — modelo de datos.
- `src/actions/` — acciones del servidor (auth, apuntes, admin, perfil).
- `src/lib/storage.ts` — archivos en `/uploads` (local). En producción reemplazar por Cloudflare R2/S3.

## Comunidad

- **Reseñas:** 1 a 5 estrellas + comentario por apunte (solo quien tiene acceso; no el autor). El promedio se guarda en el apunte y aparece en las tarjetas.
- **Seguir autores:** botón en el apunte y en el perfil; los seguidores reciben aviso y un carril en Inicio.
- **Colecciones:** carpetas privadas (`/colecciones`) para agrupar apuntes por materia o parcial.
- **Notificaciones:** campana con contador y `/notificaciones`. Eventos: apunte aprobado o rechazado, reseñas, nuevos seguidores, hitos de descargas, insignias, pedidos resueltos, pagos y retiros.
- **Pedidos:** `/pedidos`. Se pide un apunte, otros votan y alguien lo sube con «Tengo este apunte»; al aprobarse se marca resuelto y se avisa.
- **Insignias y racha:** se calculan en `src/lib/badges.ts` (catálogo editable) y se muestran en el perfil.
- **Calendario:** `/calendario`, exámenes por universidad y materia agregados por estudiantes (el staff puede eliminarlos).

## Correo

- **Qué envía:** solo el enlace de verificación del correo y, si el usuario lo pide, el de recuperar contraseña. Las notificaciones se ven únicamente dentro de la web (así no se gasta el cupo diario de Gmail).
- **Configurar:** copia las variables `SMTP_*`, `MAIL_FROM` y `APP_URL` de `.env.example` a `.env`. Sirve cualquier SMTP (Gmail con contraseña de aplicación, Brevo, Resend…). Sin `SMTP_HOST`, en desarrollo los correos se guardan en `outbox/` para abrirlos y probar los enlaces; en producción no se envían.
- **Calendario:** los exámenes de usuarios sin apuntes publicados quedan en revisión (`/admin/examenes`); staff y autores con apuntes publicados se publican al instante.

## IA (Fase 3)

- **Estudia con IA** en cada apunte: resumen, quiz interactivo, tarjetas de estudio y preguntas libres. Lee PDF con texto, .docx, .pptx, .xlsx y .txt (no fotos ni PDF escaneados).
- **Dos motores a elegir** (Gemini y DeepSeek): el estudiante elige en el panel y se recuerda su elección. El admin activa cada uno y define el preseleccionado en `/admin/ia`. Claves: `GEMINI_API_KEY` y `DEEPSEEK_API_KEY` en `.env`.
- **Cupo:** 5 consultas gratis por usuario y día (configurable), compartidas entre ambos motores; se renuevan a medianoche de Bolivia. Si la IA falla, no se cobra.
- **Tienda de IA** (`/creditos`, apagada por defecto; se activa en `/admin/ia`): paquetes de créditos que no vencen y planes prepagados con más consultas por día durante N días. Se paga por QR, igual que los apuntes; el admin confirma en `/admin/pagos`. Los planes no se renuevan solos.
- **Ahorro:** resumen, quiz y tarjetas se generan una vez por apunte y motor y se reutilizan sin gastar cupo ni tokens.
- El texto del apunte se envía al proveedor elegido: avísalo en tus términos de uso. Se trata como dato no confiable y las respuestas se validan antes de mostrarse.

## Legal

- `/terminos` y `/privacidad` (enlaces en el pie). Vienen con una **plantilla orientativa** (no es asesoría legal: que la revise un abogado).
- Se editan en **Admin → Legal** (formato simple: `# Sección`, `- viñeta`; sin HTML). Ahí defines el nombre del titular y el **correo de contacto** (público; si no lo defines, los textos dicen "nuestro correo de contacto").
- El registro exige aceptar los términos y guarda cuándo y qué versión. Si cambias los textos, los usuarios ven un aviso en su perfil para aceptar de nuevo.

## Seguridad

- **Sesión:** JWT en cookie httpOnly/SameSite=Lax (Secure en producción). Se invalida al cambiar la clave o suspender la cuenta. `SESSION_SECRET` debe tener 32+ caracteres; en producción se rechaza el valor de ejemplo (ver `.env.example`).
- **Contraseñas:** bcrypt (coste 12), mínimo 8 y máximo 72 caracteres, rechazo de claves comunes y de las que contienen tu usuario o correo. Cambio de clave en Mi perfil → Seguridad.
- **Intentos:** el login se bloquea 15 min tras 5 fallos por cuenta (30 por IP); también hay topes en registro, subida, reportes, compras y retiros (`src/lib/rate-limit.ts`, en memoria: con varias instancias usa Redis).
- **Archivos:** se valida el contenido real (magic bytes) además de la extensión, se sirven con `nosniff`, `Content-Disposition` y `sandbox`, y solo los ve quien corresponde. Aún no hay antivirus.
- **Cabeceras:** nosniff, anti-clickjacking, Referrer-Policy, Permissions-Policy, HSTS (producción) y una CSP básica en `next.config.ts`.
- **Admin:** el panel avisa si sigues con la contraseña inicial. El seed exige `ADMIN_PASSWORD` en producción.

## Pendiente (siguientes fases)

- Instalar LibreOffice en el servidor (o definir `SOFFICE_PATH`) para miniaturas de Word/Excel/PowerPoint; hoy imágenes y PDF ya tienen miniatura. `npm run thumbs` genera las que falten.
- Antivirus de archivos (ClamAV) y correo con dominio propio.
- Fase 3: IA con créditos, planes.
- Antivirus de archivos (ClamAV). CSP estricta con nonces. Para producción, correo con dominio propio (SPF/DKIM) para no caer en spam.

## Antes de lanzar (checklist)

- **Respaldos:** `npm run backup` copia la base de datos y `uploads/` a `backups/` (conserva los últimos 14; `BACKUP_DIR` para otro disco). Prográmalo a diario (Programador de tareas de Windows o cron).
- **Antivirus:** define `CLAMAV_HOST` (ver `.env.example`) y cada archivo subido se analiza con ClamAV antes de guardarse.
- **Correo con dominio propio:** con un dominio (p. ej. `apuntesya.bo`) configura SPF/DKIM en tu proveedor SMTP (Brevo, Resend, Zoho…) y pon `MAIL_FROM=ApuntesYA <no-responder@tudominio>`; así los correos de verificación no caen en spam.
- **PostgreSQL:** al lanzar, cambia `provider = "postgresql"` en `prisma/schema.prisma`, apunta `DATABASE_URL` a la base nueva y ejecuta `npx prisma migrate deploy`. Los archivos pasan de disco a almacenamiento S3/R2 reescribiendo `src/lib/storage.ts` (toda la lectura/escritura está allí).
- **App instalable (PWA):** funciona en producción (`npm run build && npm start`) con HTTPS; en el celular aparece "Instalar / Añadir a pantalla de inicio".
- **Administradores:** en Admin → Usuarios puedes dar el rol Administrador a otra cuenta de confianza y cambiar la contraseña inicial en Mi perfil.
