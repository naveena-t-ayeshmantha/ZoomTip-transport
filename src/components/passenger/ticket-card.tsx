import { Banknote, CalendarDays, Clock, CreditCard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { TicketView } from "@/lib/data/tickets";
import { formatSeats } from "@/lib/seats";
import { formatRs, formatTravelDate } from "@/lib/time";
import { cn } from "@/lib/utils";

function statusBadge(t: TicketView) {
  if (t.status === "USED") return <Badge variant="secondary">Used</Badge>;
  if (t.status === "CANCELLED") return <Badge variant="destructive">Cancelled</Badge>;
  return <Badge className="bg-success text-success-foreground">Valid</Badge>;
}

export function TicketCard({ ticket: t, compact = false }: { ticket: TicketView; compact?: boolean }) {
  const active = t.status === "VALID";
  return (
    <article className={cn("overflow-hidden rounded-2xl border bg-card transition-shadow hover:shadow-md", !active && "opacity-75")}>
      <div className={cn("flex gap-4 p-4", compact ? "flex-col items-start sm:flex-row sm:items-center" : "flex-col sm:flex-row")}>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{t.routeName}</h3>
            {statusBadge(t)}
          </div>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" /> {formatTravelDate(t.travelDate)}
              {t.isToday && " (today)"}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" /> {t.departure}
            </span>
            <span>{t.plate}</span>
            <span>
              {t.seatNumbers.length > 0 ? `Seat ${formatSeats(t.seatNumbers)}` : `${t.seats} seat${t.seats > 1 ? "s" : ""}`}
            </span>
          </p>
          <p className="flex items-center gap-2 text-sm">
            {t.paymentMethod === "ONLINE" ? <CreditCard className="size-3.5 text-muted-foreground" /> : <Banknote className="size-3.5 text-muted-foreground" />}
            <span className="font-medium tabular-nums">{formatRs(t.totalFare)}</span>
            <span className="text-muted-foreground">· {t.paymentStatus === "PAID" ? "Paid" : t.paymentStatus === "FAILED" ? "Payment failed" : "Pay on board"}</span>
          </p>
          {active && (
            <div className="pt-1">
              <p className="text-xs text-muted-foreground">One-time code</p>
              <p className="font-mono text-2xl font-bold tracking-[0.22em] text-primary sm:text-3xl sm:tracking-[0.3em]">{t.otp}</p>
            </div>
          )}
        </div>
        {active && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={t.qr}
            alt={`QR code for ticket ${t.otp}`}
            width={132}
            height={132}
            className="size-[132px] shrink-0 self-center rounded-xl border bg-white p-1.5"
          />
        )}
      </div>
    </article>
  );
}
