# Publicar ApuntesYA: Render + Neon + Cloudinary

Todo se hace desde páginas web y con una sola subida a GitHub. Los tres servicios tienen plan gratis.

| Pieza | Servicio | Para qué |
|---|---|---|
| La web | **Render** | Ejecuta ApuntesYA |
| Base de datos | **Neon** (PostgreSQL) | Usuarios, apuntes, pagos… |
| Archivos | **Cloudinary** | PDF, Word, Excel, miniaturas, fotos de perfil, QR |

> **¿Por qué Render y no Vercel?** Vercel limita cada subida a 4,5 MB y corta las funciones a los pocos segundos; un PDF de apuntes suele pesar más y las miniaturas tardan. Render ejecuta la web como un servidor normal, sin esos límites.

## Planes gratis: lo que debes saber

- **Render gratis** se duerme tras 15 min sin visitas (la primera visita tarda ~30 s en despertar). Con el plan *Starter* (7 USD/mes) no se duerme.
- **Neon gratis** (0,5 GB) es permanente. Se "adormece" unos segundos cuando no se usa; es normal.
- **Cloudinary gratis**: 25 GB en total pero **máximo 10 MB por archivo**. Por eso `render.yaml` ya fija ese tope en la web.
- Sin LibreOffice en Render, las miniaturas de Word/Excel/PowerPoint se dibujan con el texto del documento (PDF e imágenes salen igual de bien).

## Paso 1 · Sube el código a GitHub

1. Crea una cuenta en https://github.com y un repositorio **privado** llamado `apuntesya` (vacío).
2. En la carpeta del proyecto, en una terminal:
   ```bash
   git init
   git add .
   git commit -m "ApuntesYA"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/apuntesya.git
   git push -u origin main
   ```
   (Tu `.env`, la carpeta `uploads/` y las bases locales **no se suben**: ya están excluidos.)

## Paso 2 · Crea la base de datos en Neon

1. Entra a https://neon.tech → crea cuenta → **Create project**. Nombre `apuntesya`, región **AWS US East (N. Virginia)** (cerca de Render).
2. En el panel pulsa **Connect** y copia la cadena que empieza con `postgresql://…`. Desactiva el interruptor *Connection pooling* para copiar la conexión **directa**.
3. Guárdala: es tu `DATABASE_URL`.

## Paso 3 · Crea el almacenamiento en Cloudinary

1. Entra a https://cloudinary.com → crea cuenta gratis.
2. En **Dashboard → Go to API Keys** copia la línea **API environment variable**: `cloudinary://API_KEY:API_SECRET@CLOUD_NAME`.
3. Guárdala: es tu `CLOUDINARY_URL`.

## Paso 4 · Publica en Render

1. Entra a https://render.com → crea cuenta con GitHub.
2. **New → Blueprint** → elige el repositorio `apuntesya`. Render lee `render.yaml` y te pide los valores:

   | Variable | Qué poner |
   |---|---|
   | `DATABASE_URL` | la cadena de Neon (paso 2) |
   | `CLOUDINARY_URL` | la de Cloudinary (paso 3) |
   | `ADMIN_PASSWORD` | una clave fuerte: **el administrador se crea solo** con ella |
   | `ADMIN_EMAIL` | tu correo |
   | `APP_URL` | por ahora `https://apuntesya.onrender.com` (ajusta al nombre que te asigne Render) |
   | `GEMINI_API_KEY`, `DEEPSEEK_API_KEY` | tus claves de IA |
   | `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | tu Gmail y su contraseña de aplicación |

3. Pulsa **Apply**. Render instala, crea las tablas (`prisma migrate deploy`), compila y arranca (≈ 5–8 min la primera vez).
4. Abre la dirección `https://….onrender.com` que te da Render.

## Paso 5 · Primer ingreso y configuración

1. Ve a `/login` e ingresa con usuario `admin` (o el `ADMIN_USERNAME` que pusiste) y tu `ADMIN_PASSWORD`.
2. **Admin → Legal:** completa el correo de contacto.
3. **Admin → Cobros:** carga tu QR y/o los datos de tu cuenta bancaria.
4. **Admin → Catálogo:** agrega tu universidad, facultades, carreras y materias (o deja que los estudiantes las sugieran).
5. Prueba con otra cuenta: registro, correo de verificación, subir un apunte, aprobarlo desde el panel, descargarlo y usar la IA.

## Paso 6 · Actualizar la web

Cada vez que subas cambios a GitHub, Render se vuelve a desplegar solo:
```bash
git add . && git commit -m "mejoras" && git push
```

## Cuando compres el dominio

1. En Render: tu servicio → **Settings → Custom Domains → Add** → escribe `tudominio.com` y `www.tudominio.com`.
2. Render te muestra los registros DNS (un `A`/`ALIAS` y un `CNAME`): créalos en el panel de tu proveedor de dominio. El HTTPS se activa solo.
3. Cambia `APP_URL` en Render a `https://tudominio.com`.
4. Dime y te ayudo con cada paso.

## Trabajar en tu PC (desarrollo)

```bash
npm run db:dev        # terminal 1: PostgreSQL local (déjala abierta)
npm run db:migrate    # solo la primera vez, crea las tablas
npx prisma db seed    # opcional: admin y catálogo de ejemplo
npm run dev           # terminal 2: la web en http://localhost:3000
```
En tu `.env` local usa `DATABASE_URL="postgresql://postgres:postgres@localhost:5433/apuntesya"` y no pongas `CLOUDINARY_URL` (los archivos se guardan en `uploads/`).

## Checklist antes de anunciarla

- [ ] Clave del administrador fuerte.
- [ ] Correo de contacto en Admin → Legal; Términos y Privacidad revisados por un abogado.
- [ ] Métodos de pago cargados en Admin → Cobros antes de activar la venta.
- [ ] Probado el flujo completo con una cuenta de estudiante.
- [ ] Neon: en su panel puedes crear copias (branches) y restaurar a un punto anterior; revisa que esté activado.
- [ ] Correo con dominio propio (SPF/DKIM) cuando tengas dominio, para que la verificación no caiga en spam.

## Alternativa: un VPS

Si más adelante quieres más control o menos costo con mucho tráfico, ApuntesYA corre en cualquier VPS Ubuntu (Node 22, `npm ci`, `npx prisma migrate deploy`, `npm run build`, PM2 y Caddy para HTTPS), usando la misma base de Neon y guardando los archivos en disco o en Cloudinary. Con LibreOffice instalado (`apt install libreoffice-writer libreoffice-calc libreoffice-impress`) las miniaturas de Word/Excel salen con el formato real.
