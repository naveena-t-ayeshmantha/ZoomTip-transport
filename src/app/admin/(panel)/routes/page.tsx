import type { Metadata } from "next";
import { ArrowRight, Pencil } from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { RouteEditForm, RouteForm } from "@/components/admin/route-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Routes and stops" };

export default async function RoutesPage() {
  const routes = await db.route.findMany({
    orderBy: { name: "asc" },
    include: { stops: { orderBy: { sequence: "asc" }, include: { stop: true } }, _count: { select: { buses: true } } },
  });

  return (
    <>
      <PageHeader title="Routes and stops" description="The stop order drives live progress and the conductor's stop list." />
      <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">New route</CardTitle>
            <CardDescription>Add a route, then assign buses to it in Fleet.</CardDescription>
          </CardHeader>
          <CardContent>
            <RouteForm />
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-3">
          {routes.map((r) => (
            <Card key={r.id} size="sm">
              <CardHeader>
                <CardTitle>{r.name}</CardTitle>
                <CardDescription>
                  {r._count.buses} bus{r._count.buses === 1 ? "" : "es"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <ol className="flex flex-wrap items-center gap-1.5 text-sm">
                  {r.stops.map((rs, i) => (
                    <li key={rs.id} className="flex items-center gap-1.5">
                      <span className="rounded-full bg-muted px-2.5 py-0.5">{rs.stop.name}</span>
                      {i < r.stops.length - 1 && <ArrowRight className="size-3.5 text-muted-foreground" />}
                    </li>
                  ))}
                </ol>
                <details className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-primary select-none marker:hidden">
                    <Pencil className="size-3.5" /> Edit route
                  </summary>
                  <div className="mt-3">
                    <RouteEditForm route={{ id: r.id, name: r.name, stops: r.stops.map((rs) => rs.stop.name) }} />
                  </div>
                </details>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
