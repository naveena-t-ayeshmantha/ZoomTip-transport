import type { Metadata } from "next";
import { LiveControl } from "@/components/admin/live-control";
import { PageHeader } from "@/components/admin/page-header";
import { getLiveBuses } from "@/lib/data/buses";

export const metadata: Metadata = { title: "Live control" };

export default async function LivePage() {
  const buses = await getLiveBuses();
  return (
    <>
      <PageHeader title="Live control" description="Tell passengers where each bus is. Updates show on the passenger site within seconds." />
      <LiveControl buses={buses} />
    </>
  );
}
