"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { Banknote, CreditCard } from "lucide-react";
import { bookTicketAction } from "@/actions/passenger";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/components/forms/use-action-toast";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { MAX_SEATS_PER_BOOKING } from "@/lib/constants";
import type { LiveBus } from "@/lib/data/buses";
import { formatSeats } from "@/lib/seats";
import { formatRs, formatTravelDate } from "@/lib/time";
import { cn } from "@/lib/utils";
import { SeatMap } from "./seat-map";

export function BookDialog({ bus, onClose }: { bus: LiveBus | null; onClose: () => void }) {
  return (
    <Dialog open={!!bus} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">{bus && <BookForm key={bus.id} bus={bus} onClose={onClose} />}</DialogContent>
    </Dialog>
  );
}

function BookForm({ bus, onClose }: { bus: LiveBus; onClose: () => void }) {
  const router = useRouter();
  const [state, action] = useActionState(bookTicketAction, null);
  // the QR code and OTP live only in "My tickets", so go straight there after booking
  useActionToast(state, {
    onSuccess: () => {
      onClose();
      router.push("/dashboard/tickets");
    },
  });

  const [date, setDate] = useState(bus.bookableDates[0]);
  const [picked, setPicked] = useState<number[]>([]);
  const [method, setMethod] = useState<"ONLINE" | "CASH">("ONLINE");

  const left = bus.seatsLeft[date] ?? 0;
  const taken = bus.takenSeats[date] ?? [];
  // the map refreshes every few seconds; drop a pick if someone else just took that seat
  const selected = picked.filter((n) => !taken.includes(n));
  const total = bus.fare * selected.length;

  function toggle(seat: number) {
    setPicked(selected.includes(seat) ? selected.filter((n) => n !== seat) : [...selected, seat]);
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Book {bus.plate}</DialogTitle>
        <DialogDescription>
          {bus.routeName} · departs {bus.departure}
        </DialogDescription>
      </DialogHeader>

      <form action={action} className="space-y-5">
        <input type="hidden" name="busId" value={bus.id} />
        <input type="hidden" name="seatNumbers" value={selected.join(",")} />

        <div className="space-y-1.5">
          <Label htmlFor="travelDate">Travel date</Label>
          <NativeSelect id="travelDate" name="travelDate" value={date} onChange={(e) => {
              setDate(e.target.value);
              setPicked([]);
            }}>
            {bus.bookableDates.map((d) => (
              <option key={d} value={d}>
                {formatTravelDate(d)} · {bus.seatsLeft[d] ?? 0} seats left
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="space-y-2">
          <div className="flex items-baseline justify-between">
            <Label>Choose your seats</Label>
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {selected.length === 0 ? `Up to ${MAX_SEATS_PER_BOOKING} seats` : `Seat ${formatSeats(selected)}`}
            </p>
          </div>
          <SeatMap capacity={bus.capacity} layout={bus.layout} taken={taken} selected={selected} max={MAX_SEATS_PER_BOOKING} onToggle={toggle} />
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-1.5 text-sm leading-none font-medium">Payment</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: "ONLINE", label: "Pay online", sub: "Instant QR ticket", Icon: CreditCard },
                { value: "CASH", label: "Pay on board", sub: "Cash to conductor", Icon: Banknote },
              ] as const
            ).map(({ value, label, sub, Icon }) => (
              <label
                key={value}
                className={cn(
                  "flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-sm transition-all has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50",
                  method === value ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted/60",
                )}
              >
                <input type="radio" name="paymentMethod" value={value} checked={method === value} onChange={() => setMethod(value)} className="sr-only" />
                <Icon className={cn("size-5", method === value ? "text-primary" : "text-muted-foreground")} />
                <span className="font-medium">{label}</span>
                <span className="text-xs text-muted-foreground">{sub}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex items-center justify-between rounded-xl bg-muted px-4 py-3">
          <span className="text-sm text-muted-foreground">
            {selected.length} × {formatRs(bus.fare)}
          </span>
          <span className="text-xl font-bold tabular-nums">{formatRs(total)}</span>
        </div>

        {state && !state.ok && state.message && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {state.message}
          </p>
        )}

        <SubmitButton className="h-10 w-full" pendingText="Booking..." disabled={left <= 0 || selected.length === 0}>
          {left <= 0 ? "Fully booked" : selected.length === 0 ? "Select a seat" : method === "ONLINE" ? `Pay ${formatRs(total)} & book` : "Reserve seats"}
        </SubmitButton>
      </form>
    </>
  );
}
