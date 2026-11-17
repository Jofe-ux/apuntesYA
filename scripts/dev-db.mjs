// Base de datos PostgreSQL local para desarrollo (sin instalar nada aparte).
// Uso: npm run db:dev   → déjalo abierto en una terminal mientras trabajas.
// URL para el .env:  DATABASE_URL="postgresql://postgres:postgres@localhost:5433/apuntesya"
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(process.env.PGDATA_DIR ?? ".pgdata");
const port = Number(process.env.PGPORT_DEV ?? 5433);
const pg = new EmbeddedPostgres({ databaseDir: dir, user: "postgres", password: "postgres", port, persistent: true });

if (!existsSync(path.join(dir, "PG_VERSION"))) await pg.initialise();
await pg.start();
try {
  await pg.createDatabase("apuntesya");
} catch {
  /* ya existía */
}
console.log(`PostgreSQL listo en el puerto ${port}. Ctrl+C para detenerlo.`);

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
