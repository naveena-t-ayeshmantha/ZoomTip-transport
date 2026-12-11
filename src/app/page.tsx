import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BellRing, CheckCircle2, MapPinned, Ticket } from "lucide-react";
import { LiveBuses, type BoardMode } from "@/components/passenger/live-buses";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { buttonVariants } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";
import { getLiveBuses } from "@/lib/data/buses";
import { db } from "@/lib/db";

const steps = [
  { icon: MapPinned, title: "Track", text: "See which stop each bus has reached. The board refreshes by itself." },
  { icon: BellRing, title: "Save your stops", text: "Star a stop and get an alert when a bus reaches it or is about to." },
  { icon: Ticket, title: "Book a seat", text: "Pick your exact seat. Your ticket appears in My tickets after you book." },
];

export default async function HomePage() {
  const user = await getCurrentUser();
  const mode: BoardMode = !user ? "guest" : user.role === "ADMIN" ? "staff" : "passenger";
  const [buses, favorites] = await Promise.all([
    getLiveBuses(),
    mode === "passenger" && user ? db.favoriteStop.findMany({ where: { userId: user.id }, select: { stopId: true } }) : [],
  ]);
  const dashboard = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="relative isolate overflow-hidden border-b bg-[#0e0c24] text-white">
          <Image
            src="/images/hero-yutong.jpg"
            alt="Luxury Yutong intercity coach on an expressway at dusk"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center sm:object-[70%_center]"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-b from-[#0c0a22]/90 via-[#0e0c28]/80 to-[#0c0a22]/85 md:bg-gradient-to-r md:from-[#0c0a22]/95 md:via-[#120f33]/82 md:to-[#120f33]/35"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 md:py-20">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-slate-100 backdrop-blur-xs">
                <span className="size-1.5 rounded-full bg-brand-live" /> Live intercity &amp; express coach tracking
              </p>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:mt-5 sm:text-4xl md:text-5xl">
                Know where your bus is. <span className="text-[oklch(0.84_0.15_75)]">Book your seat.</span>
              </h1>
              <p className="mt-3 max-w-xl text-base text-pretty text-slate-200 sm:mt-4 sm:text-lg">
                Follow every Yutong coach stop by stop, save the stops you use, and reserve your exact seat before the bus arrives.
              </p>

              <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap">
                <a href="#buses" className={buttonVariants({ size: "lg", className: "w-full justify-center shadow-sm sm:w-auto" })}>
                  Find a bus <ArrowRight className="size-4" />
                </a>
                {user ? (
                  <Link
                    href={dashboard}
                    className={buttonVariants({
                      variant: "outline",
                      size: "lg",
                      className: "w-full justify-center border-white/25 bg-white/10 text-white backdrop-blur-xs hover:bg-white/20 hover:text-white sm:w-auto",
                    })}
                  >
                    {user.role === "ADMIN" ? "Conductor dashboard" : "My dashboard"}
                  </Link>
                ) : (
                  <Link
                    href="/register"
                    className={buttonVariants({
                      variant: "outline",
                      size: "lg",
                      className: "w-full justify-center border-white/25 bg-white/10 text-white backdrop-blur-xs hover:bg-white/20 hover:text-white sm:w-auto",
                    })}
                  >
                    Create an account
                  </Link>
                )}
              </div>

              <ul className="mt-8 grid gap-2.5 border-t border-white/15 pt-6 text-xs text-slate-200 sm:grid-cols-3 sm:gap-4 sm:text-sm">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-[oklch(0.84_0.15_75)]" /> Live stop-by-stop status
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-[oklch(0.84_0.15_75)]" /> Exact seat map booking
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-[oklch(0.84_0.15_75)]" /> Instant QR &amp; OTP ticket
                </li>
              </ul>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:px-6 md:py-14">
          <LiveBuses initial={buses} mode={mode} favoriteStopIds={favorites.map((f) => f.stopId)} />

          <section aria-labelledby="how-h">
            <h2 id="how-h" className="text-xl font-semibold tracking-tight">
              How it works
            </h2>
            <ol className="mt-5 grid gap-4 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="flex gap-4 rounded-xl border bg-card p-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="size-5" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Step {i + 1}</p>
                    <h3 className="font-semibold">{title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

// Search across the live board is client-side, but the page itself is per-user (favorites).
export const dynamic = "force-dynamic";
