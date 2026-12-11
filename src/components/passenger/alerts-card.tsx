"use client";

import { useEffect, useRef, useTransition } from "react";
import { Bell, BellOff } from "lucide-react";
import { toast } from "sonner";
import { markAlertsReadAction } from "@/actions/passenger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePolling } from "@/hooks/use-polling";
import { formatRelativeDay } from "@/lib/time";
import { cn } from "@/lib/utils";

export type AlertItem = { id: string; message: string; createdAt: string; read: boolean };

export function AlertsCard({ initial }: { initial: AlertItem[] }) {
  const { data } = usePolling<{ notifications: AlertItem[] }>("/api/notifications", { notifications: initial }, 10000);
  const [pending, start] = useTransition();
  const seen = useRef(new Set(initial.map((n) => n.id)));

  // toast anything that arrives after the page loaded
  useEffect(() => {
    for (const n of data.notifications) {
      if (!seen.current.has(n.id)) {
        seen.current.add(n.id);
        toast.info(n.message, { icon: <Bell className="size-4" /> });
      }
    }
  }, [data]);

  const unread = data.notifications.filter((n) => !n.read).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              Alerts {unread > 0 && <Badge>{unread} new</Badge>}
            </CardTitle>
            <CardDescription>When a bus reaches, or is about to reach, one of your saved stops.</CardDescription>
          </div>
          {unread > 0 && (
            <Button variant="ghost" size="sm" disabled={pending} onClick={() => start(() => markAlertsReadAction())}>
              Mark read
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {data.notifications.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
            <BellOff className="size-6" /> No alerts yet. Save a stop to get notified.
          </div>
        ) : (
          data.notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                "rounded-lg border-l-4 px-3 py-2 text-sm",
                n.read ? "border-l-border bg-muted/50 text-muted-foreground" : "border-l-brand-live bg-success text-success-foreground",
              )}
            >
              {n.message} <small className="ml-1 opacity-70">{formatRelativeDay(new Date(n.createdAt))}</small>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
