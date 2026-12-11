"use client";

import dynamic from "next/dynamic";
import { startTransition, useActionState, useRef, useState, useTransition } from "react";
import { AlertTriangle, BadgeCheck, Banknote, Camera, CameraOff, ScanLine, XCircle } from "lucide-react";
import { toast } from "sonner";
import { boardTicketAction, lookupTicketAction, type TicketCheck } from "@/actions/admin";
import { SubmitButton } from "@/components/forms/submit-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { formatSeats } from "@/lib/seats";
import { formatRs, formatTravelDate } from "@/lib/time";
import { cn } from "@/lib/utils";

// The camera library touches browser-only APIs, so it is never rendered on the server.
const QrScanner = dynamic(() => import("./qr-scanner"), {
  ssr: false,
  loading: () => <Skeleton className="mx-auto aspect-square w-full max-w-sm rounded-xl" />,
});

const VERDICT_STYLE: Record<TicketCheck["verdict"], { cls: string; Icon: typeof BadgeCheck; title: string }> = {
  valid: { cls: "border-brand-live/40 bg-success text-success-foreground", Icon: BadgeCheck, title: "Valid ticket" },
  unpaid: { cls: "border-brand-amber/50 bg-warning text-warning-foreground", Icon: Banknote, title: "Collect payment" },
  used: { cls: "border-brand-red/40 bg-destructive/10 text-destructive", Icon: XCircle, title: "Already used" },
  "wrong-date": { cls: "border-brand-amber/50 bg-warning text-warning-foreground", Icon: AlertTriangle, title: "Wrong date" },
  cancelled: { cls: "border-brand-red/40 bg-destructive/10 text-destructive", Icon: XCircle, title: "Cancelled" },
};

export function VerifyTicket() {
  const [state, action, lookingUp] = useActionState(lookupTicketAction, null);
  const [boarding, startBoarding] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  // remembers which lookup result the conductor already dealt with
  const [dismissedFor, setDismissed] = useState<unknown>(null);
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const result = state?.ok && state.data && dismissedFor !== state ? state.data : null;
  const canBoard = result && (result.verdict === "valid" || result.verdict === "unpaid");
  const style = result ? VERDICT_STYLE[result.verdict] : null;

  /** One path for both the camera and the OTP box. */
  function check(code: string) {
    const fd = new FormData();
    fd.set("code", code);
    setDismissed(null);
    startTransition(() => action(fd));
  }

  function reset() {
    setDismissed(state);
    if (inputRef.current) inputRef.current.value = "";
    if (!scanning) inputRef.current?.focus();
  }

  function board() {
    if (!result) return;
    startBoarding(async () => {
      const res = await boardTicketAction(result.id);
      if (res?.ok) {
        toast.success(`${result.passenger} boarded.`);
        reset();
      } else toast.error(res?.message ?? "Could not board this ticket.");
    });
  }

  function toggleCamera() {
    setCameraError(null);
    setScanning((on) => !on);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ScanLine className="size-5 text-primary" /> Verify ticket
        </CardTitle>
        <CardDescription>Scan the passenger&apos;s QR code, or type their 6-digit OTP.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button type="button" variant={scanning ? "outline" : "default"} size="lg" className="w-full" onClick={toggleCamera} aria-pressed={scanning}>
          {scanning ? <CameraOff className="size-4" /> : <Camera className="size-4" />}
          {scanning ? "Close camera" : "Scan QR with camera"}
        </Button>

        {cameraError && (
          <p role="alert" className="flex items-start gap-2 rounded-lg border border-brand-amber/50 bg-warning px-3 py-2.5 text-sm text-warning-foreground">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {cameraError}
          </p>
        )}

        {scanning && (
          <QrScanner
            paused={!!result || lookingUp}
            onDetect={(value) => {
              if (inputRef.current) inputRef.current.value = value;
              check(value);
            }}
            onError={(message) => {
              setCameraError(message);
              setScanning(false);
            }}
          />
        )}

        <form action={action} onSubmit={() => setDismissed(null)} className="space-y-2">
          <Label htmlFor="code">Or enter the OTP</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="code"
              name="code"
              ref={inputRef}
              inputMode="numeric"
              autoComplete="off"
              placeholder="483920"
              className="min-w-0 flex-1 font-mono"
            />
            <SubmitButton size="lg" className="w-full shrink-0 sm:w-auto" pendingText="Checking…">
              Check
            </SubmitButton>
          </div>
        </form>

        {state && !state.ok && state.message && (
          <p role="alert" className="flex items-center gap-2 rounded-lg border border-brand-red/40 bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive">
            <XCircle className="size-4 shrink-0" /> {state.message}
          </p>
        )}

        {result && style && (
          <div role="status" className={cn("animate-fade-up space-y-3 rounded-xl border p-4", style.cls)}>
            <div className="flex items-center gap-2 font-semibold">
              <style.Icon className="size-5" /> {style.title}
            </div>
            <p className="text-sm">{result.detail}</p>
            <dl className="grid grid-cols-1 gap-y-1 text-sm text-foreground sm:grid-cols-[110px_1fr] sm:gap-x-4">
              <dt className="text-muted-foreground">Passenger</dt>
              <dd className="font-medium">{result.passenger}</dd>
              <dt className="text-muted-foreground">Route</dt>
              <dd>{result.routeName}</dd>
              <dt className="text-muted-foreground">Bus</dt>
              <dd>
                {result.plate} · {result.departure}
              </dd>
              <dt className="text-muted-foreground">Date</dt>
              <dd>{formatTravelDate(result.travelDate)}</dd>
              <dt className="text-muted-foreground">Seats</dt>
              <dd>
                {result.seatNumbers.length > 0 ? formatSeats(result.seatNumbers) : result.seats} · {formatRs(result.totalFare)}
              </dd>
            </dl>
            <div className="flex flex-col gap-2 sm:flex-row">
              {canBoard && (
                <Button onClick={board} disabled={boarding} className="flex-1">
                  {result.verdict === "unpaid" ? `Collect ${formatRs(result.totalFare)} & board` : "Mark as boarded"}
                </Button>
              )}
              <Button variant="outline" onClick={reset} disabled={boarding} className="flex-1 bg-background">
                {scanning ? "Scan next ticket" : "Clear"}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
