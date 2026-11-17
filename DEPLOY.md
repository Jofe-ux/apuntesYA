# Publicar ApuntesYA: Render + Neon + Cloudflare R2

Todo se hace desde páginas web y con una sola subida a GitHub.

| Pieza | Servicio | Para qué | Costo inicial |
|---|---|---|---|
| La web | **Render** | Ejecuta ApuntesYA | gratis (se duerme) o 7 USD/mes |
| Base de datos | **Neon** (PostgreSQL) | Usuarios, apuntes, pagos… | gratis, permanente |
| Archivos | **Cloudflare R2** | PDF, Word, Excel, miniaturas, fotos, QR | 10 GB gratis, sin cobro por descargas |

> **¿Por qué Render y no Vercel?** Vercel limita cada subida a 4,5 MB y corta las funciones a los pocos segundos; un PDF de apuntes suele pesar más y las miniaturas tardan. Render ejecuta la web como un servidor normal, sin esos límites.

## Lo que debes saber de los planes gratis

- **Render gratis** se duerme tras 15 min sin visitas (la primera visita tarda ~30 s). El plan *Starter* (7 USD/mes) no se duerme.
- **Neon gratis** (0,5 GB) es permanente; se adormece unos segundos si no se usa.
- **Cloudflare R2** pide una tarjeta al activarlo, pero el plan gratis (10 GB) no cobra mientras no lo superes.

## LibreOffice: miniaturas fieles de Word, Excel y PowerPoint

Con LibreOffice, la vista previa de un documento se ve **idéntica al original**; sin él se dibuja una hoja con el texto del documento (los PDF y las imágenes salen perfectos en ambos casos).

- **En tu PC (Windows):** ya lo tienes instalado; en `.env` pon `SOFFICE_PATH="C:\Program Files\LibreOffice\program\soffice.exe"`.
- **En Render:** el proyecto trae un `Dockerfile` que ya instala LibreOffice. Pero LibreOffice consume mucha memoria (≈ 1–2 GB al convertir). En el plan gratis o Starter (512 MB) podría tumbar la web, por eso `render.yaml` lo deja **desactivado** (`DISABLE_LIBREOFFICE=1`) y la web usa el modo texto sin riesgo.
  Para activarlo: en Render → tu servicio → **Settings → Instance Type → Standard** (2 GB, 25 USD/mes) y en **Environment** cambia `DISABLE_LIBREOFFICE` a `0`.
- **Alternativa económica:** un VPS de 2 GB (≈ 6 USD/mes) con la misma imagen Docker o con `apt install libreoffice-writer libreoffice-calc libreoffice-impress`.

Mi recomendación: empieza con el modo texto y activa LibreOffice cuando tengas ingresos o muchos usuarios.

## Paso 1 · Sube el código a GitHub

El repositorio ya está preparado (una confirmación hecha, `origin` apuntando a `https://github.com/Jofe-ux/apuntesYA.git`, sin `.env` ni archivos subidos). En la carpeta del proyecto:

```bash
git push -u origin main
```
La primera vez GitHub te pide iniciar sesión en el navegador. El repositorio debe existir en GitHub (vacío); créalo en https://github.com/new con el nombre `apuntesYA` y márcalo como **privado**.

## Paso 2 · Base de datos en Neon

1. https://neon.tech → crea cuenta → **Create project**, nombre `apuntesya`, región **AWS US East (N. Virginia)**.
2. Pulsa **Connect**, desactiva *Connection pooling* y copia la cadena `postgresql://…`.
3. Guárdala: es tu `DATABASE_URL`.

## Paso 3 · Archivos en Cloudflare R2

1. https://dash.cloudflare.com → crea cuenta → menú **R2 Object Storage** → activa R2 (te pedirá la tarjeta).
2. **Create bucket**: nombre `apuntesya`, ubicación *Automatic*. Déjalo **privado** (no actives acceso público).
3. En la página principal de R2 copia tu **Account ID** (→ `R2_ACCOUNT_ID`).
4. **Manage API tokens → Create API token**: permiso **Object Read & Write**, limitado al bucket `apuntesya`. Copia el **Access Key ID** (→ `R2_ACCESS_KEY_ID`) y el **Secret Access Key** (→ `R2_SECRET_ACCESS_KEY`); el secreto solo se muestra una vez.

## Paso 4 · Publica en Render

1. https://render.com → crea cuenta con GitHub.
2. **New → Blueprint** → elige el repositorio `apuntesYA`. Render lee `render.yaml` y te pide:

   | Variable | Qué poner |
   |---|---|
   | `DATABASE_URL` | la cadena de Neon |
   | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | los de R2 (el bucket ya es `apuntesya`) |
   | `ADMIN_PASSWORD` | una clave fuerte: **el administrador se crea solo** con ella |
   | `ADMIN_EMAIL` | tu correo |
   | `APP_URL` | `https://apuntesya.onrender.com` (ajústalo al nombre que Render te asigne) |
   | `GEMINI_API_KEY`, `DEEPSEEK_API_KEY` | tus claves de IA |
   | `BREVO_API_KEY`, `MAIL_FROM` | para los correos de verificación: ver "Correos en Render" abajo |

3. **Apply**. Render construye la imagen (≈ 10–15 min la primera vez, por LibreOffice), crea las tablas y arranca.
4. Abre la dirección `https://….onrender.com`.

## Correos en Render: por qué no llegaban y cómo arreglarlo

**Render gratis bloquea el envío por SMTP** (puertos 25, 465 y 587), así que Gmail por SMTP no funciona allí aunque la contraseña sea correcta: el correo simplemente nunca sale. Dos soluciones:

- **A (gratis): Brevo por HTTPS.** El sistema ya lo soporta.
  1. Crea cuenta en https://www.brevo.com (gratis, 300 correos al día).
  2. **Senders, Domains & Dedicated IPs → Senders → Add a sender**: agrega el correo desde el que enviarás (por ejemplo tu Gmail) y confírmalo con el código que te llega.
  3. **SMTP & API → API Keys → Generate a new API key** y copia la clave (`xkeysib-…`).
  4. En Render → **Environment**: agrega `BREVO_API_KEY` con esa clave y pon `MAIL_FROM` = `ApuntesYA <el-correo-que-verificaste>`. Puedes borrar las variables `SMTP_*`.
  5. Guarda; Render reinicia. Prueba en **Admin → Correo → Enviar prueba**.
  Mientras uses un Gmail como remitente, parte de los correos pueden ir a spam. Con tu dominio (SPF/DKIM en Brevo) llegan a la bandeja de entrada.
- **B (de pago): subir a una instancia de pago de Render** (Starter, 7 USD/mes). Desbloquea los puertos 465/587 y tu Gmail SMTP vuelve a funcionar, y además la web deja de dormirse.

Cuando tengas dominio, también puedes usar Resend (`RESEND_API_KEY` + `MAIL_FROM` con tu dominio).

## Paso 5 · Primer ingreso y configuración

1. `/login` → usuario `admin` (o tu `ADMIN_USERNAME`) y tu `ADMIN_PASSWORD`.
2. **Admin → Legal:** correo de contacto.
3. **Admin → Cobros:** tu QR y/o datos bancarios. Luego en **Admin → IA** activa el interruptor "Venta de créditos y planes" (y en Ventas y ganancias el de apuntes de pago): mientras estén apagados, nadie ve planes, paquetes ni datos de pago.
3b. **Admin → Correo:** envía un correo de prueba y comprueba que llegue.
4. **Admin → Catálogo:** tu universidad, facultades, carreras y materias.
5. Prueba con otra cuenta: registro, correo de verificación, subir un apunte, aprobarlo, descargarlo y usar la IA.

## Paso 6 · Actualizar la web

Cada `git push` redespliega solo:
```bash
git add . && git commit -m "mejoras" && git push
```

## Cuando compres el dominio

1. Render → tu servicio → **Settings → Custom Domains → Add** → `tudominio.com` y `www.tudominio.com`.
2. Crea en tu proveedor de dominio los registros DNS que Render te muestre; el HTTPS se activa solo.
3. Cambia `APP_URL` en Render a `https://tudominio.com`.
4. Dime y te ayudo con cada paso.

## Trabajar en tu PC (desarrollo)

```bash
npm run db:dev        # terminal 1: PostgreSQL local (déjala abierta)
npm run db:migrate    # solo la primera vez, crea las tablas
npx prisma db seed    # opcional: admin y catálogo de ejemplo
npm run dev           # terminal 2: la web en http://localhost:3000
```
En tu `.env` local: `DATABASE_URL="postgresql://postgres:postgres@localhost:5433/apuntesya"` y sin variables `R2_*` (los archivos se guardan en `uploads/`).

## Checklist antes de anunciarla

- [ ] Clave del administrador fuerte.
- [ ] Correo de contacto en Admin → Legal; Términos y Privacidad revisados por un abogado.
- [ ] Métodos de pago cargados en Admin → Cobros antes de activar la venta.
- [ ] Probado el flujo completo con una cuenta de estudiante.
- [ ] Neon: revisa que estén activados sus respaldos (restauración a un punto anterior).
- [ ] Correo con dominio propio (SPF/DKIM) cuando tengas dominio, para que la verificación no caiga en spam.
