"use client";

import { useState, useTransition } from "react";
import { BellRing, Check, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { updateBusLocationAction } from "@/actions/admin";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { LiveBus } from "@/lib/data/buses";
import { cn } from "@/lib/utils";

/**
 * One card per bus. Tap a stop to pick it, then confirm. The two steps are
 * deliberate: confirming alerts every passenger who saved that stop, so a stray
 * tap on a bumpy road must not send anything.
 */
export function LiveControl({ buses }: { buses: LiveBus[] }) {
  if (buses.length === 0) {
    return <p className="rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">Add a bus in Fleet first.</p>;
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {buses.map((bus) => (
        <BusControl key={bus.id} bus={bus} />
      ))}
    </div>
  );
}

function BusControl({ bus }: { bus: LiveBus }) {
  const [pending, start] = useTransition();
  const idx = bus.stops.findIndex((s) => s.id === bus.currentStopId);
  const suggested = bus.stops[idx + 1]?.id ?? null; // the stop after the current one (first stop if not started)
  const [picked, setPicked] = useState<string | null>(null);
  const target = bus.stops.find((s) => s.id === (picked ?? suggested)) ?? null;
  const atEnd = idx === bus.stops.length - 1;

  function send(stopId: string) {
    start(async () => {
      const fd = new FormData();
      fd.set("busId", bus.id);
      fd.set("stopId", stopId);
      const res = await updateBusLocationAction(null, fd);
      if (res?.ok) {
        toast.success(res.message);
        setPicked(null);
      } else toast.error(res?.message ?? "Could not update the bus.");
    });
  }

  return (
    <article className="space-y-4 rounded-xl border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold">{bus.plate}</h2>
          <p className="truncate text-sm text-muted-foreground">
            {bus.routeName} - departs {bus.departure}
          </p>
        </div>
        <Badge variant={bus.currentStop ? "default" : "secondary"} className="shrink-0">
          {bus.currentStop ?? "Not started"}
        </Badge>
      </div>

      <fieldset disabled={pending} className="space-y-2">
        <legend className="mb-2 text-xs font-medium text-muted-foreground">Select the stop the bus has reached</legend>
        <ol className="grid gap-2 sm:grid-cols-2">
          {bus.stops.map((s, i) => {
            const current = i === idx;
            const selected = s.id === target?.id && !current;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setPicked(s.id)}
                  disabled={current}
                  aria-pressed={selected}
                  aria-current={current ? "location" : undefined}
                  className={cn(
                    "flex h-11 w-full items-center gap-2.5 rounded-lg border px-3 text-left text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                    current && "border-primary bg-primary text-primary-foreground",
                    selected && "border-primary bg-accent text-accent-foreground ring-1 ring-primary",
                    !current && !selected && i < idx && "bg-muted/60 text-muted-foreground",
                    !current && !selected && i >= idx && "bg-card hover:border-primary/50",
                  )}
                >
                  <span className="grid size-5 shrink-0 place-items-center text-xs tabular-nums">{i < idx ? <Check className="size-4" /> : i + 1}</span>
                  <span className="truncate">{s.name}</span>
                  {current && <span className="ml-auto text-xs font-normal opacity-90">Here now</span>}
                </button>
              </li>
            );
          })}
        </ol>

        <div className="flex flex-col gap-2 pt-2 sm:flex-row">
          <Button size="lg" className="h-11 flex-1" disabled={!target || pending} onClick={() => target && send(target.id)}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <BellRing className="size-4" />}
            {target ? `Arrived at ${target.name}` : atEnd ? "Trip complete" : "Select a stop"}
          </Button>
          <Button variant="outline" size="lg" className="h-11" disabled={pending || idx === -1} onClick={() => send("NOT_STARTED")}>
            <RotateCcw className="size-4" /> {atEnd ? "Start new trip" : "Reset"}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Passengers who saved the stop are told the bus has reached it, and those who saved the next stop are told it is approaching.</p>
      </fieldset>
    </article>
  );
}
