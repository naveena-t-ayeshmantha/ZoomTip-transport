import { getLiveBuses } from "@/lib/data/buses";

export const dynamic = "force-dynamic";

/** Public live board (the old app exposed the same data at /api/buses/live). */
export async function GET() {
  const buses = await getLiveBuses();
  return Response.json({ buses }, { headers: { "Cache-Control": "no-store" } });
}
