// Таза Node ESM seed — идемпотентті.
// admin бар болса — қайта жасамайды, тек паролін жаңартады.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const username = process.env.ADMIN_USERNAME || "admin";
  const password = process.env.ADMIN_PASSWORD || "admin12345";
  const name = process.env.ADMIN_NAME || "Жүйе әкімшісі";

  const passwordHash = await bcrypt.hash(password, 10);

  const existing = await prisma.user.findUnique({ where: { username } });

  if (existing) {
    await prisma.user.update({
      where: { username },
      data: { passwordHash, role: "admin", name },
    });
    console.log(`✔ Admin "${username}" паролі жаңартылды.`);
  } else {
    await prisma.user.create({
      data: {
        username,
        name,
        passwordHash,
        role: "admin",
      },
    });
    console.log(`✔ Admin "${username}" құрылды.`);
  }
}

main()
  .catch((e) => {
    console.error("Seed қатесі:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
