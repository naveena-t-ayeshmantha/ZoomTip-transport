import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Bus, Pencil, Plus } from "lucide-react";
import { BusPhotoForm } from "@/components/admin/bus-photo-form";
import { PageHeader } from "@/components/admin/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { formatRs } from "@/lib/time";

export const metadata: Metadata = { title: "Fleet" };

export default async function BusesPage() {
  const buses = await db.bus.findMany({ orderBy: [{ departure: "asc" }], include: { route: true, currentStop: true } });

  return (
    <>
      <PageHeader
        title="Fleet"
        description={`${buses.length} bus${buses.length === 1 ? "" : "es"}`}
        actions={
          <Link href="/admin/buses/new" className={buttonVariants({ size: "lg" })}>
            <Plus className="size-4" /> Add bus
          </Link>
        }
      />

      {buses.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">No buses yet. Add your first bus.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {buses.map((b) => (
            <article key={b.id} className="overflow-hidden rounded-xl border border-border/90 bg-[radial-gradient(125%_90%_at_100%_0%,color-mix(in_oklch,var(--primary)_9%,var(--card))_0%,var(--card)_55%,color-mix(in_oklch,var(--brand-amber)_6%,var(--card))_100%)] shadow-xs">
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-[radial-gradient(ellipse_at_top_right,oklch(0.32_0.11_272),oklch(0.16_0.045_272))]">
                {b.imageUrl ? (
                  <>
                    <Image src={b.imageUrl} alt={`Yutong coach ${b.plate}`} fill sizes="(min-width: 1280px) 25vw, (min-width: 640px) 40vw, 100vw" className="object-cover" />
                    <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0d0b22]/50 via-transparent to-[#0d0b22]/20" />
                  </>
                ) : (
                  <Bus className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-1/2 text-white/35" strokeWidth={1.25} />
                )}
              </div>
              <div className="space-y-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-semibold">{b.plate}</h2>
                  <Badge variant="secondary">{b.currentStop?.name ?? "Not started"}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {b.route.name}
                  <br />
                  {b.departure} - {formatRs(b.fare)} - {b.capacity} seats ({b.layout})
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Link href={`/admin/buses/${b.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                    <Pencil className="size-3.5" /> Edit
                  </Link>
                  <BusPhotoForm busId={b.id} />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
