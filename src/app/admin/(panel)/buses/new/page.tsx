import type { Metadata } from "next";
import { BusForm } from "@/components/admin/bus-form";
import { PageHeader } from "@/components/admin/page-header";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Add bus" };

export default async function NewBusPage() {
  const routes = await db.route.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <PageHeader title="Add bus" description="Register a bus on a route. Passengers can book it as soon as it is saved." />
      <BusForm routes={routes} />
    </>
  );
}
