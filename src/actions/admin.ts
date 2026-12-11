"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, pick, succeed, type ActionState } from "@/lib/action-state";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireAdmin } from "@/lib/auth/session";
import { TICKET_QR_PREFIX } from "@/lib/constants";
import { db } from "@/lib/db";
import { deleteImage, saveImage, UploadError } from "@/lib/storage";
import { formatClock, formatTravelDate, todayISO } from "@/lib/time";
import { SEAT_LAYOUTS } from "@/lib/seats";
import { fieldErrors, isObjectId, isUniqueViolation, OBJECT_ID, passwordSchema, usernameSchema } from "@/lib/validation";

// ── Buses ───────────────────────────────────────────────────────────────────
const busSchema = z.object({
  plate: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9 -]{3,15}$/, "Letters, numbers, spaces and dashes only"),
  routeId: z.string().regex(OBJECT_ID, "Choose a route"),
  departure: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a departure time"),
  fare: z.coerce.number().int().min(1, "Enter a fare").max(100000),
  capacity: z.coerce.number().int().min(1, "At least 1 seat").max(120, "At most 120 seats"),
  layout: z.enum(SEAT_LAYOUTS, "Choose a seat layout"),
});

/**
 * Create a bus, or edit one when the form carries a `busId`. Editing is
 * refused when it would strand existing bookings (fewer seats than already
 * booked, or a different route while tickets are still valid).
 */
export async function saveBusAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const keep = pick(formData, "plate", "routeId", "departure", "fare", "capacity", "layout");
  const parsed = busSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error), keep);

  const route = await db.route.findUnique({ where: { id: parsed.data.routeId } });
  if (!route) return fail("That route doesn't exist.", { routeId: ["Choose a route"] }, keep);

  const rawId = String(formData.get("busId") ?? "");
  const existing = rawId ? (isObjectId(rawId) ? await db.bus.findUnique({ where: { id: rawId } }) : null) : undefined;
  if (existing === null) return fail("That bus no longer exists.");

  if (existing) {
    const today = todayISO();
    const beyond = await db.bookingSeat.count({
      where: { busId: existing.id, travelDate: { gte: today }, seatNumber: { gt: parsed.data.capacity } },
    });
    if (beyond > 0) {
      return fail(`Seats above ${parsed.data.capacity} are already booked on upcoming trips.`, { capacity: ["Too low for existing bookings"] }, keep);
    }
    if (parsed.data.routeId !== existing.routeId) {
      const open = await db.booking.count({ where: { busId: existing.id, status: "VALID", travelDate: { gte: today } } });
      if (open > 0) {
        return fail(`${open} upcoming ticket${open === 1 ? " is" : "s are"} still valid for this bus, so its route can't change yet.`, { routeId: ["Has upcoming bookings"] }, keep);
      }
    }
  }

  let image = null;
  try {
    image = await saveImage(formData.get("image"), "buses");
  } catch (e) {
    if (e instanceof UploadError) return fail(e.message, { image: [e.message] }, keep);
    throw e;
  }

  try {
    if (existing) {
      await db.bus.update({
        where: { id: existing.id },
        data: {
          ...parsed.data,
          // the old "current stop" may not be on the new route
          ...(parsed.data.routeId !== existing.routeId ? { currentStopId: null } : {}),
          ...(image ? { imageUrl: image.url, imageKey: image.key } : {}),
        },
      });
      if (image) await deleteImage(existing.imageKey);
    } else {
      await db.bus.create({ data: { ...parsed.data, imageUrl: image?.url ?? null, imageKey: image?.key ?? null } });
    }
  } catch (e) {
    await deleteImage(image?.key);
    if (isUniqueViolation(e)) return fail("A bus with that plate already exists.", { plate: ["Plate already exists"] }, keep);
    throw e;
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/");
  return succeed(existing ? `Bus ${parsed.data.plate} updated.` : `Bus ${parsed.data.plate} added.`);
}

export async function updateBusPhotoAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const busId = String(formData.get("busId") ?? "");
  const bus = isObjectId(busId) ? await db.bus.findUnique({ where: { id: busId } }) : null;
  if (!bus) return fail("Bus not found.");

  let image = null;
  try {
    image = await saveImage(formData.get("image"), "buses");
  } catch (e) {
    if (e instanceof UploadError) return fail(e.message);
    throw e;
  }
  if (!image) return fail("Choose an image first.");

  await db.bus.update({ where: { id: busId }, data: { imageUrl: image.url, imageKey: image.key } });
  await deleteImage(bus.imageKey);
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard");
  return succeed("Photo updated.");
}

/** Move a bus to a stop and alert every passenger who saved that stop. */
export async function updateBusLocationAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const busId = String(formData.get("busId") ?? "");
  const stopId = String(formData.get("stopId") ?? "");

  if (!isObjectId(busId) || (stopId !== "NOT_STARTED" && !isObjectId(stopId))) return fail("Choose a stop first.");

  const bus = await db.bus.findUnique({
    where: { id: busId },
    include: { route: { include: { stops: true } } },
  });
  if (!bus) return fail("Bus not found.");

  const onRoute = stopId === "NOT_STARTED" || bus.route.stops.some((s) => s.stopId === stopId);
  if (!onRoute) return fail("That stop isn't on this bus's route.");

  if (stopId === "NOT_STARTED") {
    await db.bus.update({ where: { id: busId }, data: { currentStopId: null } });
    revalidatePath("/admin", "layout");
    return succeed(`${bus.plate} reset to "Not started".`);
  }

  const stop = await db.stop.findUniqueOrThrow({ where: { id: stopId } });

  // Passengers who saved this stop hear "reached"; those who saved the next
  // stop on the route hear "approaching".
  const ordered = [...bus.route.stops].sort((a, b) => a.sequence - b.sequence);
  const here = ordered.findIndex((s) => s.stopId === stopId);
  const nextStopId = ordered[here + 1]?.stopId ?? null;
  const nextStop = nextStopId ? await db.stop.findUnique({ where: { id: nextStopId } }) : null;

  const reachedBy = await db.favoriteStop.findMany({ where: { stopId }, select: { userId: true } });
  const approachingBy = nextStopId ? await db.favoriteStop.findMany({ where: { stopId: nextStopId }, select: { userId: true } }) : [];

  await db.$transaction([
    db.bus.update({ where: { id: busId }, data: { currentStopId: stopId } }),
    db.notification.createMany({
      data: [
        ...reachedBy.map((w) => ({ userId: w.userId, busId, message: `Bus ${bus.plate} has reached ${stop.name}.` })),
        ...approachingBy.map((w) => ({
          userId: w.userId,
          busId,
          message: `Bus ${bus.plate} is approaching ${nextStop?.name} - next stop after ${stop.name}.`,
        })),
      ],
    }),
  ]);

  const alerted = reachedBy.length + approachingBy.length;
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard");
  return succeed(`${bus.plate} is now at ${stop.name}. ${alerted} alert${alerted === 1 ? "" : "s"} sent.`);
}

// ── Routes ──────────────────────────────────────────────────────────────────
const routeSchema = z.object({
  name: z.string().trim().min(3, "Give the route a name").max(80),
  stops: z
    .string()
    .transform((v) => v.split(",").map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(60)).min(2, "Enter at least two stops, separated by commas").max(30)),
});

export async function createRouteAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const keep = pick(formData, "name", "stops");
  const parsed = routeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error), keep);
  const { name, stops } = parsed.data;

  const unique = [...new Map(stops.map((s) => [s.toLowerCase(), s])).values()];
  if (unique.length !== stops.length) return fail("A stop appears twice.", { stops: ["Each stop can only appear once"] }, keep);

  try {
    await db.$transaction(async (tx) => {
      const route = await tx.route.create({ data: { name } });
      for (const [i, stopName] of stops.entries()) {
        const stop = await tx.stop.upsert({ where: { name: stopName }, create: { name: stopName }, update: {} });
        await tx.routeStop.create({ data: { routeId: route.id, stopId: stop.id, sequence: i + 1 } });
      }
    });
  } catch (e) {
    if (isUniqueViolation(e)) return fail("A route with that name already exists.", { name: ["Name already exists"] }, keep);
    throw e;
  }

  revalidatePath("/admin", "layout");
  return succeed(`Route "${name}" created.`);
}

const routeEditSchema = routeSchema.extend({ routeId: z.string().regex(OBJECT_ID) });

/** Rename a route and/or replace its ordered stop list. */
export async function updateRouteAction(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  const keep = pick(formData, "name", "stops");
  const parsed = routeEditSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error), keep);
  const { routeId, name, stops } = parsed.data;

  const unique = [...new Map(stops.map((x) => [x.toLowerCase(), x])).values()];
  if (unique.length !== stops.length) return fail("A stop appears twice.", { stops: ["Each stop can only appear once"] }, keep);

  try {
    await db.$transaction(async (tx) => {
      const route = await tx.route.findUnique({ where: { id: routeId } });
      if (!route) throw new Error("ROUTE_GONE");
      await tx.route.update({ where: { id: routeId }, data: { name } });
      await tx.routeStop.deleteMany({ where: { routeId } });
      const ids: string[] = [];
      for (const [i, stopName] of stops.entries()) {
        const stop = await tx.stop.upsert({ where: { name: stopName }, create: { name: stopName }, update: {} });
        await tx.routeStop.create({ data: { routeId, stopId: stop.id, sequence: i + 1 } });
        ids.push(stop.id);
      }
      // a bus parked at a stop that is no longer on its route goes back to "Not started"
      await tx.bus.updateMany({ where: { routeId, currentStopId: { not: null, notIn: ids } }, data: { currentStopId: null } });
    });
  } catch (e) {
    if (e instanceof Error && e.message === "ROUTE_GONE") return fail("That route no longer exists.");
    if (isUniqueViolation(e)) return fail("A route with that name already exists.", { name: ["Name already exists"] }, keep);
    throw e;
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard");
  revalidatePath("/");
  return succeed(`Route "${name}" updated.`);
}

// ── Ticket verification ─────────────────────────────────────────────────────
export type TicketCheck = {
  verdict: "valid" | "unpaid" | "used" | "wrong-date" | "cancelled";
  id: string;
  passenger: string;
  routeName: string;
  plate: string;
  departure: string;
  travelDate: string;
  seats: number;
  seatNumbers: number[];
  totalFare: number;
  detail: string;
};

export async function lookupTicketAction(_: ActionState<TicketCheck>, formData: FormData): Promise<ActionState<TicketCheck>> {
  await requireAdmin();
  const raw = String(formData.get("code") ?? "").trim();
  if (!raw) return fail("Enter an OTP or scan a QR value.");

  const include = {
    user: true,
    bus: { include: { route: true } },
    seatNumbers: { orderBy: { seatNumber: "asc" } },
  } as const;
  const booking = /^\d{6}$/.test(raw)
    ? // several tickets could share an OTP across days; prefer today's open one
      ((await db.booking.findFirst({
        where: { otp: raw, status: "VALID", travelDate: todayISO() },
        include,
      })) ??
      (await db.booking.findFirst({ where: { otp: raw }, orderBy: { createdAt: "desc" }, include })))
    : await db.booking.findUnique({
        where: { token: raw.startsWith(TICKET_QR_PREFIX) ? raw.slice(TICKET_QR_PREFIX.length) : raw },
        include,
      });

  if (!booking) return fail("No ticket matches that code.");

  const base = {
    id: booking.id,
    passenger: booking.user.name,
    routeName: booking.bus.route.name,
    plate: booking.bus.plate,
    departure: booking.bus.departure,
    travelDate: booking.travelDate,
    seats: booking.seats,
    seatNumbers: booking.seatNumbers.map((s) => s.seatNumber),
    totalFare: booking.totalFare,
  };

  let verdict: TicketCheck["verdict"];
  let detail: string;
  if (booking.status === "CANCELLED") {
    verdict = "cancelled";
    detail = "This ticket was cancelled.";
  } else if (booking.status === "USED") {
    verdict = "used";
    detail = `Already used${booking.boardedAt ? ` at ${formatClock(booking.boardedAt)}` : ""}.`;
  } else if (booking.travelDate !== todayISO()) {
    verdict = "wrong-date";
    detail = `This ticket is for ${formatTravelDate(booking.travelDate)}, not today.`;
  } else if (booking.paymentStatus !== "PAID") {
    verdict = "unpaid";
    detail = "Valid for today - passenger chose to pay on board. Collect the fare before boarding.";
  } else {
    verdict = "valid";
    detail = "Ticket is valid. Passenger can board.";
  }

  return succeed(detail, { ...base, verdict, detail });
}

export async function boardTicketAction(bookingId: string): Promise<ActionState> {
  await requireAdmin();
  if (!isObjectId(bookingId)) return fail("This ticket can't be boarded.");
  const booking = await db.booking.findUnique({ where: { id: bookingId } });
  if (!booking || booking.status !== "VALID") return fail("This ticket can't be boarded.");
  if (booking.travelDate !== todayISO()) return fail("This ticket isn't for today.");

  await db.booking.update({
    where: { id: bookingId },
    data: { status: "USED", boardedAt: new Date(), paymentStatus: "PAID" },
  });
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard");
  return succeed("Passenger marked as boarded.");
}

// ── Admin credentials (was an unauthenticated endpoint in the old app) ──────
const credentialsSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newUsername: z.union([z.literal(""), usernameSchema]),
    newPassword: z.union([z.literal(""), passwordSchema]),
  })
  .refine((v) => v.newUsername || v.newPassword, { message: "Enter a new username and/or a new password", path: ["newUsername"] });

export async function updateCredentialsAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const keep = pick(formData, "newUsername");
  const parsed = credentialsSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error), keep);
  const { currentPassword, newUsername, newPassword } = parsed.data;

  const row = await db.user.findUniqueOrThrow({ where: { id: admin.id } });
  if (!(await verifyPassword(currentPassword, row.passwordHash))) {
    return fail("Current password is incorrect.", { currentPassword: ["Incorrect password"] });
  }

  try {
    await db.user.update({
      where: { id: admin.id },
      data: {
        ...(newUsername ? { username: newUsername } : {}),
        ...(newPassword ? { passwordHash: await hashPassword(newPassword) } : {}),
      },
    });
  } catch (e) {
    if (isUniqueViolation(e)) return fail("That username is taken.", { newUsername: ["Username already exists"] }, keep);
    throw e;
  }
  return succeed("Credentials updated.");
}
