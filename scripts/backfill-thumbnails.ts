// Genera miniaturas para apuntes que aún no tienen (p. ej. subidos antes de esta función).
// Uso: npm run thumbs
import { PrismaClient } from "@prisma/client";
import { readStored, deleteStored } from "../src/lib/storage";
import { makeThumbnail } from "../src/lib/thumbnail";

const db = new PrismaClient();

async function main() {
  const notes = await db.note.findMany({
    where: { thumbnail: null },
    include: { files: { orderBy: { position: "asc" }, take: 1 } },
  });
  let ok = 0;
  for (const n of notes) {
    const main = n.files[0];
    if (!main) continue;
    try {
      const thumb = await makeThumbnail(await readStored(main.storedName), main.mimeType, main.originalName);
      if (thumb) {
        await db.note.update({ where: { id: n.id }, data: { thumbnail: thumb } }).catch(async (e) => {
          await deleteStored(thumb);
          throw e;
        });
        ok++;
      }
    } catch (e) {
      console.warn(`Saltado ${n.id}:`, e instanceof Error ? e.message : e);
    }
  }
  console.log(`Miniaturas generadas: ${ok} de ${notes.length}`);
}

main().finally(() => db.$disconnect());
