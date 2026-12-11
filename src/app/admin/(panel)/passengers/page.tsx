import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Passengers" };

export default async function PassengersPage() {
  const passengers = await db.user.findMany({
    where: { role: "PASSENGER" },
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { _count: { select: { bookings: true } } },
  });

  return (
    <>
      <PageHeader title="Passengers" description={`${passengers.length} registered`} />
      {passengers.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">No passengers have registered yet.</CardContent>
        </Card>
      ) : (
        <>
          <ul className="space-y-2.5 sm:hidden">
            {passengers.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border bg-card p-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <Avatar size="sm">
                    {p.avatarUrl && <AvatarImage src={p.avatarUrl} alt="" />}
                    <AvatarFallback>{p.name.slice(0, 1).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      @{p.username} · {p.phone ?? "—"}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-medium tabular-nums">
                  {p._count.bookings} ticket{p._count.bookings === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>

          <Card className="hidden sm:block">
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Username</TableHead>
                    <TableHead className="text-right">Tickets</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {passengers.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar size="sm">
                            {p.avatarUrl && <AvatarImage src={p.avatarUrl} alt="" />}
                            <AvatarFallback>{p.name.slice(0, 1).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{p.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>{p.phone}</TableCell>
                      <TableCell className="text-muted-foreground">@{p.username}</TableCell>
                      <TableCell className="text-right tabular-nums">{p._count.bookings}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
