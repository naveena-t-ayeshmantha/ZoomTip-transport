"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { fail, pick, succeed, type ActionState } from "@/lib/action-state";
import { requirePassenger } from "@/lib/auth/session";
import { MAX_SEATS_PER_BOOKING } from "@/lib/constants";
import { bookableDatesFor } from "@/lib/data/buses";
import { uniqueOtp } from "@/lib/data/tickets";
import { db } from "@/lib/db";
import { takePayment } from "@/lib/payments";
import { deleteImage, saveImage, UploadError } from "@/lib/storage";
import { formatRs, formatTravelDate } from "@/lib/time";
import { fieldErrors, isObjectId, isUniqueViolation, isWriteConflict, objectIdSchema, phoneSchema } from "@/lib/validation";
import { randomBytes } from "node:crypto";

class BookingError extends Error {}
class SeatTakenError extends Error {}

const bookingSchema = z.object({
  busId: objectIdSchema,
  // "3,4,12" - the seats picked on the seat map
  seatNumbers: z
    .string()
    .transform((v) => v.split(",").map((n) => n.trim()).filter(Boolean).map(Number))
    .pipe(
      z
        .array(z.number().int().min(1).max(500))
        .min(1, "Choose at least one seat")
        .max(MAX_SEATS_PER_BOOKING, `You can book up to ${MAX_SEATS_PER_BOOKING} seats at a time`)
        .refine((a) => new Set(a).size === a.length, "Each seat can only be picked once"),
    ),
  travelDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  paymentMethod: z.enum(["ONLINE", "CASH"]),
});

/**
 * Book specific seats. The fare, seat availability and date are all decided on
 * the server - the old app trusted a `totalFare` posted by the browser. Two
 * passengers can never hold the same seat: BookingSeat has a unique key on
 * (bus, date, seat), so the loser of a race gets a clear error instead.
 */
export async function bookTicketAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requirePassenger();
  const parsed = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please check your booking details.", fieldErrors(parsed.error));
  const { busId, seatNumbers, travelDate, paymentMethod } = parsed.data;

  let booking;
  try {
    booking = await db.$transaction(async (tx) => {
      const bus = await tx.bus.findUnique({ where: { id: busId }, include: { route: true } });
      if (!bus) throw new BookingError("That bus no longer exists.");
      if (!bookableDatesFor(bus.departure).includes(travelDate)) {
        throw new BookingError("This bus can't be booked for that date.");
      }

      if (seatNumbers.some((n) => n > bus.capacity)) throw new BookingError("One of those seats doesn't exist on this bus.");

      const clash = await tx.bookingSeat.findMany({
        where: { busId, travelDate, seatNumber: { in: seatNumbers } },
        select: { seatNumber: true },
      });
      if (clash.length > 0) throw new SeatTakenError();

      const created = await tx.booking.create({
        data: {
          userId: user.id,
          busId,
          travelDate,
          seats: seatNumbers.length,
          totalFare: bus.fare * seatNumbers.length,
          paymentMethod,
          paymentStatus: "PENDING",
          otp: await uniqueOtp(),
          token: randomBytes(18).toString("base64url"),
          seatNumbers: { create: seatNumbers.map((seatNumber) => ({ busId, travelDate, seatNumber })) },
        },
      });
      return { ...created, routeName: bus.route.name };
    });
  } catch (e) {
    if (e instanceof BookingError) return fail(e.message);
    // SeatTakenError: seen while checking. P2002 / P2034: another request won the race - MongoDB reports
    // two transactions fighting over the same unique key as a "write conflict" (P2034).
    if (e instanceof SeatTakenError || isUniqueViolation(e) || isWriteConflict(e)) {
      return fail("Someone just booked one of those seats. Please pick again.");
    }
    throw e;
  }

  const payment = await takePayment({ amount: booking.totalFare, method: paymentMethod, bookingId: booking.id });
  if (payment.status === "FAILED") {
    // cancelling frees the seats for other passengers
    await db.$transaction([
      db.bookingSeat.deleteMany({ where: { bookingId: booking.id } }),
      db.booking.update({ where: { id: booking.id }, data: { paymentStatus: "FAILED", status: "CANCELLED" } }),
    ]);
    return fail("Payment failed - you have not been charged. Please try again.");
  }
  if (payment.status === "PAID") {
    await db.booking.update({ where: { id: booking.id }, data: { paymentStatus: "PAID" } });
  }

  revalidatePath("/dashboard");
  const paid = payment.status === "PAID";
  return succeed(
    paid
      ? `Booked ${booking.routeName} on ${formatTravelDate(travelDate)} - ${formatRs(booking.totalFare)} paid.`
      : `Booked ${booking.routeName} on ${formatTravelDate(travelDate)} - pay ${formatRs(booking.totalFare)} to the conductor.`,
  );
}

// ── Favorite stops ──────────────────────────────────────────────────────────
export async function addFavoriteAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requirePassenger();
  const stopId = String(formData.get("stopId") ?? "");
  if (!isObjectId(stopId)) return fail("Choose a stop first.");

  const stop = await db.stop.findUnique({ where: { id: stopId } });
  if (!stop) return fail("That stop doesn't exist.");

  await db.favoriteStop.upsert({
    where: { userId_stopId: { userId: user.id, stopId } },
    create: { userId: user.id, stopId },
    update: {},
  });
  revalidatePath("/dashboard");
  revalidatePath("/");
  return succeed(`${stop.name} saved - we'll alert you when a bus gets there.`);
}

export async function removeFavoriteAction(stopId: string) {
  const user = await requirePassenger();
  if (!isObjectId(stopId)) return;
  await db.favoriteStop.deleteMany({ where: { userId: user.id, stopId } });
  revalidatePath("/dashboard");
  revalidatePath("/");
}

// ── Notifications ───────────────────────────────────────────────────────────
export async function markAlertsReadAction() {
  const user = await requirePassenger();
  await db.notification.updateMany({ where: { userId: user.id, readAt: null }, data: { readAt: new Date() } });
  revalidatePath("/dashboard");
}

// ── Profile ─────────────────────────────────────────────────────────────────
const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  phone: phoneSchema,
});

export async function updateProfileAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requirePassenger();
  const keep = pick(formData, "name", "phone");
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail("Please fix the highlighted fields.", fieldErrors(parsed.error), keep);

  const clash = await db.user.findFirst({ where: { phone: parsed.data.phone, NOT: { id: user.id } } });
  if (clash) return fail("That phone number belongs to another account.", { phone: ["Already registered"] }, keep);

  let avatar = null;
  try {
    avatar = await saveImage(formData.get("avatar"), "avatars");
  } catch (e) {
    if (e instanceof UploadError) return fail(e.message, { avatar: [e.message] }, keep);
    throw e;
  }

  await db.user.update({
    where: { id: user.id },
    data: {
      ...parsed.data,
      ...(avatar ? { avatarUrl: avatar.url, avatarKey: avatar.key } : {}),
    },
  });
  if (avatar) await deleteImage(user.avatarKey);

  revalidatePath("/dashboard", "layout");
  return succeed("Profile updated.");
}
