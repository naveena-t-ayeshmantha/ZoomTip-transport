import "server-only";
import type { PaymentMethod } from "@/lib/constants";

export type PaymentResult = { status: "PAID" | "PENDING" | "FAILED"; reference?: string };

/**
 * Payment gateway seam. The original app simply marked "Online" bookings as
 * paid; this keeps that behaviour as a mock but isolates it so you can plug in
 * PayHere / Stripe / Genie here without touching the booking action.
 */
export async function takePayment(input: {
  amount: number;
  method: PaymentMethod;
  bookingId: string;
}): Promise<PaymentResult> {
  if (input.method === "CASH") return { status: "PENDING" };

  // MOCK: pretend the card was charged successfully.
  await new Promise((r) => setTimeout(r, 400));
  return { status: "PAID", reference: `mock_${input.bookingId}` };
}
