"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { ImagePlus } from "lucide-react";
import { saveBusAction } from "@/actions/admin";
import { FieldShell, FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/components/forms/use-action-toast";
import { SeatMap } from "@/components/passenger/seat-map";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { LAYOUT_LABEL, SEAT_LAYOUTS } from "@/lib/seats";

export type BusFormBus = {
  id: string;
  plate: string;
  routeId: string;
  departure: string;
  fare: number;
  capacity: number;
  layout: string;
  imageUrl: string | null;
};

/** Add a bus (no `bus`) or edit one. The seat preview updates as you type. */
export function BusForm({ routes, bus }: { routes: { id: string; name: string }[]; bus?: BusFormBus }) {
  const router = useRouter();
  const [state, action] = useActionState(saveBusAction, null);
  const [preview, setPreview] = useState<string | null>(null);
  const [capacity, setCapacity] = useState(String(bus?.capacity ?? 40));
  const [layout, setLayout] = useState(bus?.layout ?? "2+2");
  useActionToast(state, { onSuccess: () => router.push("/admin/buses") });
  const e = state?.errors;
  const v = state?.values;
  const seats = Math.min(120, Math.max(0, Math.floor(Number(capacity)) || 0));

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1fr_320px]" noValidate>
      {bus && <input type="hidden" name="busId" value={bus.id} />}

      <div className="grid min-w-0 content-start gap-4 sm:grid-cols-2">
        <FormField label="Bus number" name="plate" placeholder="NB-1234" defaultValue={v?.plate ?? bus?.plate} required errors={e?.plate} />

        <FieldShell id="routeId" label="Route" errors={e?.routeId} hint={routes.length ? undefined : "Create a route first."}>
          <NativeSelect id="routeId" name="routeId" defaultValue={v?.routeId ?? bus?.routeId ?? ""} required aria-invalid={e?.routeId ? true : undefined}>
            <option value="" disabled>
              Choose a route
            </option>
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </NativeSelect>
        </FieldShell>

        <FormField label="Departure time" name="departure" type="time" defaultValue={v?.departure ?? bus?.departure} required errors={e?.departure} />
        <FormField label="Fare per seat (Rs)" name="fare" type="number" min={1} inputMode="numeric" defaultValue={v?.fare ?? bus?.fare} required errors={e?.fare} />

        <FormField
          label="Total seats"
          name="capacity"
          type="number"
          min={1}
          max={120}
          inputMode="numeric"
          value={capacity}
          onChange={(ev) => setCapacity(ev.target.value)}
          required
          errors={e?.capacity}
        />
        <FieldShell id="layout" label="Seat layout" errors={e?.layout} hint="Seats left of the aisle + seats right of it.">
          <NativeSelect id="layout" name="layout" value={layout} onChange={(ev) => setLayout(ev.target.value)}>
            {SEAT_LAYOUTS.map((l) => (
              <option key={l} value={l}>
                {LAYOUT_LABEL[l]}
              </option>
            ))}
          </NativeSelect>
        </FieldShell>

        <div className="sm:col-span-2">
          <FieldShell id="image" label="Bus photo" errors={e?.image} hint="JPG, PNG, WebP or GIF, up to 4 MB. Leave empty to keep the current photo.">
            <label className="flex min-h-16 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-input p-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted focus-within:ring-3 focus-within:ring-ring/50">
              {preview || bus?.imageUrl ? (
                preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="Selected photo preview" className="size-12 rounded-md object-cover" />
                ) : (
                  <Image src={bus!.imageUrl!} alt={`Bus ${bus!.plate}`} width={48} height={48} className="size-12 rounded-md object-cover" />
                )
              ) : (
                <span className="grid size-12 place-items-center rounded-md bg-muted">
                  <ImagePlus className="size-5" />
                </span>
              )}
              <span>{preview ? "New photo selected" : bus?.imageUrl ? "Tap to replace the photo" : "Tap to choose a photo"}</span>
              <Input
                id="image"
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  setPreview(f ? URL.createObjectURL(f) : null);
                }}
              />
            </label>
          </FieldShell>
        </div>

        {state && !state.ok && state.message && !state.errors && (
          <p role="alert" className="text-sm font-medium text-destructive sm:col-span-2">
            {state.message}
          </p>
        )}

        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <SubmitButton size="lg" className="h-10" pendingText="Saving...">
            {bus ? "Save changes" : "Add bus"}
          </SubmitButton>
          <Link href="/admin/buses" className={buttonVariants({ variant: "outline", size: "lg", className: "h-10" })}>
            Cancel
          </Link>
        </div>
      </div>

      <div className="min-w-0 space-y-2 rounded-xl border bg-card p-4">
        <p className="text-sm font-medium">Seat layout preview</p>
        <p className="text-xs text-muted-foreground">{seats} seats</p>
        <SeatMap capacity={seats} layout={layout} preview />
      </div>
    </form>
  );
}
