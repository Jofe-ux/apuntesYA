# Imagen para Render (y cualquier hosting con Docker): ApuntesYA + LibreOffice para miniaturas fieles de Word/Excel/PowerPoint.
FROM node:22-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      openssl ca-certificates \
      libreoffice-writer libreoffice-calc libreoffice-impress \
      fonts-liberation fonts-dejavu-core fonts-crosextra-carlito fonts-crosextra-caladea \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci --include=dev

COPY . .
RUN npm run build

# HOME escribible: LibreOffice guarda su perfil temporal allí
ENV NODE_ENV=production HOME=/tmp PORT=10000
EXPOSE 10000

# Aplica las migraciones pendientes y arranca (el administrador se crea solo al iniciar)
CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
