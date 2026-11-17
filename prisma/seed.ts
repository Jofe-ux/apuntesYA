import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

async function main() {
  // Administrador inicial (cambia la contraseña con ADMIN_PASSWORD en .env)
  // En producción es obligatorio definir una contraseña propia
  if (process.env.NODE_ENV === "production" && !process.env.ADMIN_PASSWORD)
    throw new Error("Define ADMIN_PASSWORD antes de ejecutar el seed en producción");
  const password = process.env.ADMIN_PASSWORD ?? "Admin12345";
  await db.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      email: process.env.ADMIN_EMAIL ?? "admin@apuntesya.local",
      password: await bcrypt.hash(password, 11),
      role: "ADMIN",
    },
  });

  // Ejemplo de catálogo para UPSA (edítalo desde el panel admin)
  const upsa = await db.university.upsert({
    where: { name: "Universidad Privada San Francisco de Asís" },
    update: {},
    create: { name: "Universidad Privada San Francisco de Asís", shortName: "UPSA", city: "Santa Cruz" },
  });
  const ing = await db.faculty.upsert({
    where: { universityId_name: { universityId: upsa.id, name: "Ingeniería" } },
    update: {},
    create: { name: "Ingeniería", universityId: upsa.id },
  });
  const sis = await db.career.upsert({
    where: { facultyId_name: { facultyId: ing.id, name: "Ingeniería de Sistemas" } },
    update: {},
    create: { name: "Ingeniería de Sistemas", facultyId: ing.id },
  });
  for (const [name, semester] of [["Cálculo I", 1], ["Programación I", 1], ["Base de Datos", 4]] as const) {
    await db.subject.upsert({
      where: { careerId_name: { careerId: sis.id, name } },
      update: {},
      create: { name, semester, careerId: sis.id },
    });
  }
  console.log("Seed listo. Admin: admin / (ADMIN_PASSWORD o Admin12345)");
}

main().finally(() => db.$disconnect());
