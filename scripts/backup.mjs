// Respaldo de la base de datos (SQLite) y de los archivos subidos.
// Uso: npm run backup            → crea backups/AAAA-MM-DD_HHMM/ y conserva los últimos 14
//      BACKUP_DIR=D:/respaldos npm run backup   → otra carpeta (ideal: otro disco o una nube sincronizada)
// Prográmalo a diario: Windows → Programador de tareas (node scripts/backup.mjs); Linux → cron.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const keep = Number(process.env.BACKUP_KEEP ?? 14);
const base = path.resolve(process.env.BACKUP_DIR ?? path.join(root, "backups"));
const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`;
const dest = path.join(base, stamp);
mkdirSync(dest, { recursive: true });

const dbDir = path.join(root, "prisma");
const dbFiles = readdirSync(dbDir).filter((f) => f.endsWith(".db") || f.endsWith(".db-wal") || f.endsWith(".db-shm"));
if (dbFiles.length === 0) console.log("ℹ La base de datos es PostgreSQL: respáldala con los backups de Neon o con pg_dump. Este script copia solo uploads/ (si usas disco).");
for (const f of dbFiles) cpSync(path.join(dbDir, f), path.join(dest, f));
if (existsSync(path.join(root, "uploads"))) cpSync(path.join(root, "uploads"), path.join(dest, "uploads"), { recursive: true });

// Rotación: borra los respaldos más antiguos
const all = readdirSync(base, { withFileTypes: true }).filter((d) => d.isDirectory() && /^\d{4}-\d{2}-\d{2}_\d{4}$/.test(d.name)).map((d) => d.name).sort();
for (const old of all.slice(0, Math.max(0, all.length - keep))) rmSync(path.join(base, old), { recursive: true, force: true });
console.log(`Respaldo listo: ${dest} (${dbFiles.length} archivo(s) de base de datos + uploads). Se conservan los últimos ${keep}.`);
