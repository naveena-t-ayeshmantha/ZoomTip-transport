import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BusForm } from "@/components/admin/bus-form";
import { PageHeader } from "@/components/admin/page-header";
import { db } from "@/lib/db";
import { isObjectId } from "@/lib/validation";

export const metadata: Metadata = { title: "Edit bus" };

export default async function EditBusPage({ params }: PageProps<"/admin/buses/[id]">) {
  const { id } = await params;
  if (!isObjectId(id)) notFound();

  const [bus, routes] = await Promise.all([
    db.bus.findUnique({ where: { id } }),
    db.route.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!bus) notFound();

  return (
    <>
      <PageHeader title={`Edit ${bus.plate}`} description="Change the route, schedule, seats or photo." />
      {/* key: remount with fresh values after every save */}
      <BusForm key={bus.updatedAt.toISOString()} routes={routes} bus={bus} />
    </>
  );
}
