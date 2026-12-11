import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, type Stop } from "@prisma/client";

const db = new PrismaClient();

/**
 * Safe to run more than once: everything is looked up before it is created,
 * so re-seeding never duplicates data or overwrites changes made in the app.
 */
async function main() {
  // ── Conductor / admin (credentials come from .env, never hard-coded) ──
  const username = (process.env.ADMIN_USERNAME ?? "admin").toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 8) throw new Error("Set ADMIN_PASSWORD (min 8 chars) in .env before seeding.");

  const existing = await db.user.findUnique({ where: { username } });
  if (!existing) {
    await db.user.create({
      data: { name: "Administrator", username, passwordHash: await bcrypt.hash(password, 12), role: "ADMIN" },
    });
    console.log(`Admin "${username}" created`);
  } else {
    console.log(`Admin "${username}" already exists (run "npm run admin:reset" to reset its password)`);
  }

  // ── Stops and routes ──
  const names = ["Negombo", "Ja-Ela", "Wattala", "Colombo Fort"];
  const stops: Stop[] = [];
  for (const name of names) stops.push(await db.stop.upsert({ where: { name }, create: { name }, update: {} }));

  async function ensureRoute(name: string, ordered: typeof stops) {
    const found = await db.route.findUnique({ where: { name } });
    if (found) return found;
    return db.route.create({
      data: { name, stops: { create: ordered.map((s, i) => ({ stopId: s.id, sequence: i + 1 })) } },
    });
  }
  const toColombo = await ensureRoute("Negombo - Colombo", stops);
  const toNegombo = await ensureRoute("Colombo - Negombo", [...stops].reverse());

  // ── Sample buses (Yutong coaches with unified architectural backdrop) ──
  const buses = [
    { plate: "NB-1234", routeId: toColombo.id, departure: "07:30", fare: 180, capacity: 40, layout: "2+2", currentStopId: stops[1].id, imageUrl: "/images/buses/yutong-bay-1.jpg" },
    { plate: "NB-5678", routeId: toColombo.id, departure: "09:00", fare: 180, capacity: 40, layout: "2+2", imageUrl: "/images/buses/yutong-bay-2.jpg" },
    { plate: "CB-2468", routeId: toNegombo.id, departure: "08:15", fare: 180, capacity: 33, layout: "2+1", imageUrl: "/images/buses/yutong-bay-3.jpg" },
    { plate: "CB-1357", routeId: toNegombo.id, departure: "17:30", fare: 200, capacity: 45, layout: "3+2", imageUrl: "/images/buses/yutong-bay-4.jpg" },
  ];
  for (const b of buses) {
    const existingBus = await db.bus.findUnique({ where: { plate: b.plate }, select: { id: true, imageUrl: true } });
    if (!existingBus) {
      await db.bus.create({ data: b });
    } else if (!existingBus.imageUrl || existingBus.imageUrl.startsWith("/images/buses/yutong-")) {
      await db.bus.update({ where: { id: existingBus.id }, data: { imageUrl: b.imageUrl } });
    }
  }
  console.log(`${names.length} stops, 2 routes and ${buses.length} buses ready`);

  // ── Test passenger (development only) ──
  if (process.env.NODE_ENV !== "production") {
    const demo = await db.user.findUnique({ where: { username: "nimal" } });
    if (!demo) {
      await db.user.create({
        data: {
          name: "Nimal Perera",
          phone: "0771234567",
          username: "nimal",
          passwordHash: await bcrypt.hash("password123", 12),
        },
      });
      console.log('Test passenger created (username "nimal", password "password123")');
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
