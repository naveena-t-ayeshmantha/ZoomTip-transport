import type { Metadata } from "next";
import Link from "next/link";
import { Ticket } from "lucide-react";
import { TicketCard } from "@/components/passenger/ticket-card";
import { buttonVariants } from "@/components/ui/button";
import { requirePassenger } from "@/lib/auth/session";
import { getTicketsFor } from "@/lib/data/tickets";
import { todayISO } from "@/lib/time";

export const metadata: Metadata = { title: "My tickets" };

/**
 * The only page that shows a ticket's QR code and OTP. Tickets are read with
 * the id of the signed-in passenger (from the session), never from the URL or
 * the request body, so nobody can ask for someone else's.
 */
export default async function TicketsPage() {
  const user = await requirePassenger();
  const tickets = await getTicketsFor(user.id);

  const today = todayISO();
  const upcoming = tickets.filter((t) => t.status === "VALID" && t.travelDate >= today);
  const past = tickets.filter((t) => !upcoming.includes(t));

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">My tickets</h1>
        <p className="mt-1 text-muted-foreground">Show the QR code to the conductor, or read out the 6-digit code.</p>
      </div>

      <section aria-labelledby="up-h" className="space-y-4">
        <h2 id="up-h" className="text-lg font-semibold">
          Upcoming
        </h2>
        {upcoming.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-card p-10 text-center">
            <Ticket className="mx-auto size-8 text-muted-foreground/60" strokeWidth={1.5} />
            <p className="mt-3 text-sm text-muted-foreground">You have no upcoming tickets.</p>
            <Link href="/dashboard#buses" className={`${buttonVariants()} mt-4`}>
              Find a bus
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {upcoming.map((t) => (
              <TicketCard key={t.id} ticket={t} />
            ))}
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section aria-labelledby="past-h" className="space-y-4">
          <h2 id="past-h" className="text-lg font-semibold">
            Booking history
          </h2>
          <div className="space-y-3">
            {past.map((t) => (
              <TicketCard key={t.id} ticket={t} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
