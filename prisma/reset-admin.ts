import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

/** Recovery path for a forgotten admin login: sets ADMIN_USERNAME's password to ADMIN_PASSWORD from .env. */
const db = new PrismaClient();

async function main() {
  const username = (process.env.ADMIN_USERNAME ?? "admin").toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 8) throw new Error("Set ADMIN_PASSWORD (min 8 chars) in .env first.");

  const passwordHash = await bcrypt.hash(password, 12);
  await db.user.upsert({
    where: { username },
    create: { name: "Administrator", username, passwordHash, role: "ADMIN" },
    update: { passwordHash, role: "ADMIN" },
  });
  console.log(`Admin "${username}" password reset from .env`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
