import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 8,
  });
  return Response.json(
    {
      notifications: rows.map((n) => ({
        id: n.id,
        message: n.message,
        createdAt: n.createdAt.toISOString(),
        read: n.readAt !== null,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
