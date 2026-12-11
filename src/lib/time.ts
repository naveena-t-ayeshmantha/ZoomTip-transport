/** All "business" dates/times are evaluated in one app time zone, not the server's. */
export const APP_TIMEZONE = process.env.APP_TIMEZONE || "Asia/Colombo";

/** Today's date as YYYY-MM-DD in the app time zone. */
export function todayISO(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Current wall-clock time as "HH:mm" (24h) in the app time zone. */
export function nowHHmm(now = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function formatTravelDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export function formatClock(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

/** "07:52" today, "Yesterday", or "12 Mar". */
export function formatRelativeDay(date: Date): string {
  const d = todayISO(date);
  const today = todayISO();
  if (d === today) return formatClock(date);
  if (d === addDaysISO(today, -1)) return "Yesterday";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIMEZONE,
    day: "numeric",
    month: "short",
  }).format(date);
}

export function formatRs(amount: number): string {
  return `Rs ${amount.toLocaleString("en-LK")}`;
}
