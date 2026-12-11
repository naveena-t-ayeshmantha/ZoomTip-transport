import "server-only";
import QRCode from "qrcode";
import { db } from "@/lib/db";
import { TICKET_QR_PREFIX } from "@/lib/constants";
import { randomDigits } from "@/lib/auth/password";
import { todayISO } from "@/lib/time";

export type TicketView = {
  id: string;
  routeName: string;
  plate: string;
  departure: string;
  travelDate: string;
  seats: number;
  seatNumbers: number[];
  totalFare: number;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  otp: string;
  qr: string; // data: URL (SVG)
  boardedAt: string | null;
  isToday: boolean;
};

export async function qrFor(token: string): Promise<string> {
  const svg = await QRCode.toString(`${TICKET_QR_PREFIX}${token}`, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#0f172a", light: "#ffffff" },
  });
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export async function getTicketsFor(userId: string): Promise<TicketView[]> {
  const rows = await db.booking.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 30,
    include: { bus: { include: { route: true } }, seatNumbers: { orderBy: { seatNumber: "asc" } } },
  });
  const today = todayISO();
  return Promise.all(
    rows.map(async (r) => ({
      id: r.id,
      routeName: r.bus.route.name,
      plate: r.bus.plate,
      departure: r.bus.departure,
      travelDate: r.travelDate,
      seats: r.seats,
      // cancelled bookings release their seats, so this is empty for them
      seatNumbers: r.seatNumbers.map((s) => s.seatNumber),
      totalFare: r.totalFare,
      paymentMethod: r.paymentMethod,
      paymentStatus: r.paymentStatus,
      status: r.status,
      otp: r.otp,
      qr: await qrFor(r.token),
      boardedAt: r.boardedAt?.toISOString() ?? null,
      isToday: r.travelDate === today,
    })),
  );
}

/** A 6-digit code not currently used by another open ticket. */
export async function uniqueOtp(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const otp = randomDigits(6);
    const clash = await db.booking.findFirst({ where: { otp, status: "VALID" }, select: { id: true } });
    if (!clash) return otp;
  }
  return randomDigits(6);
}
