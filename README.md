# ZoomTIP (Next.js)

Pay first, board without waiting. A rebuild of the original ASP.NET + static-HTML prototype as a full-stack
**Next.js 16 (App Router) + TypeScript + Tailwind v4 + shadcn/ui + Prisma** app.

**Passengers** register, track buses live, pick exact seats on a seat map, pay, and get a QR code plus a 6-digit
one-time code for each booking. They can save favorite stops and are alerted when a bus reaches a saved stop or is
about to (it is the next stop). **Conductors (admins)** move buses between stops, verify tickets by scanning the QR
code with the phone camera or typing the OTP, and manage buses, routes and passengers.

## Run it locally

```bash
cd zoomtip-next
npm install
cp .env.example .env        # then edit SESSION_SECRET (32+ chars) and ADMIN_PASSWORD
npm run setup               # prisma generate + create SQLite DB + seed
npm run dev                 # http://localhost:3000
```

Seeded accounts (development):

| Role      | Username | Password                              |
| --------- | -------- | ------------------------------------- |
| Admin     | `admin`  | `ADMIN_PASSWORD` from your `.env`     |
| Passenger | `nimal`  | `password123` (dev seed only)         |

Password reset codes are "sent" by SMS; in development they are **printed in the terminal** running `npm run dev`.

### Already ran an earlier version?

This version adds the `BookingSeat` table. Run `npm install` (regenerates the Prisma client) and `npm run db:push`,
then restart `npm run dev`. Bookings made before this change have no seat numbers and keep showing "N seats".

## Seat map and double-booking

Each booked seat is one `BookingSeat` row with a **unique key on (bus, date, seat number)**. The booking action checks
for clashes, and the database refuses a duplicate even if two passengers submit at the same instant: the second one
gets "Someone just booked one of those seats". Cancelling a booking (failed payment) deletes its seat rows, which
frees the seats. The seat map re-reads availability every 5 seconds and un-selects a seat if someone else takes it.
Layout is 2 + 2 seats per row; capacity comes from `Bus.capacity`.

## Scanning tickets (conductor)

Admin > Operations > **Verify ticket**: "Scan QR with camera", or type the OTP. Both end in the same check
(valid / pay on board / already used / wrong date / cancelled), then "Mark as boarded". Scanner: `@yudiel/react-qr-scanner`
(`src/components/admin/qr-scanner.tsx`).

- **Camera needs HTTPS.** `http://localhost` is fine on your computer, but a phone opening `http://192.168.x.x:3000`
  is not a secure context and the browser will refuse the camera. Test on a phone with `npx next dev --experimental-https`
  (accept the self-signed certificate warning) or use a deployed `https://` address. The OTP field always works.
- Browsers without a native `BarcodeDetector` (iPhone Safari, desktop Firefox) download a small decoder (WASM) from
  jsDelivr the first time the camera opens, so they need internet access. Chrome on Android decodes natively.

## Scripts

| Script                 | What it does                                            |
| ---------------------- | ------------------------------------------------------- |
| `npm run dev`          | Dev server                                              |
| `npm run build` / `start` | Production build / server                            |
| `npm run setup`        | generate client, push schema, seed                      |
| `npm run db:reset`     | wipe the DB and re-seed                                 |
| `npm run db:studio`    | Prisma Studio (browse the DB)                           |
| `npm run admin:reset`  | set the admin password back to `ADMIN_PASSWORD` in .env |
| `npm run typecheck`    | TypeScript check                                        |

## Structure

```
prisma/              schema.prisma, seed.ts, reset-admin.ts
src/
  proxy.ts           route guard (Next 16 name for middleware)
  actions/           Server Actions: auth, passenger, admin  (all validated with zod)
  app/
    page.tsx                      landing
    login | register | reset-password | admin/login
    dashboard/ (+ profile)        passenger area
    admin/(panel)/                operations, buses, routes, passengers, settings
    api/buses/live, api/notifications, uploads/[...path]
  components/        ui/ (shadcn), forms/, site/, auth/, passenger/ (seat-map, book-dialog, ticket-card), admin/ (verify-ticket, qr-scanner)
  lib/
    auth/            JWT session cookie (jose), bcrypt passwords
    storage/         image upload drivers: local | cloudinary | s3
    data/            buses.ts (live board), tickets.ts (QR/OTP)
    payments.ts      payment seam (mock gateway)   sms.ts  SMS seam (console in dev)
```

## Database

`User(role)`, `Stop`, `Route`, `RouteStop(sequence)`, `Bus`, `Booking` (qr `token`, `otp`, status), `BookingSeat`, `FavoriteStop`, `Notification`, `PasswordReset`.
Fare, seat availability and dates are always computed on the server.

### Switching to PostgreSQL
1. `npm i @prisma/adapter-pg pg` and `npm rm @prisma/adapter-better-sqlite3 better-sqlite3`
2. `prisma/schema.prisma`: `provider = "postgresql"`
3. `.env`: `DATABASE_URL="postgresql://user:pass@localhost:5432/zoomtip"`
4. `src/lib/db.ts` and the two scripts in `prisma/`: use `new PrismaPg({ connectionString })` as the adapter
5. `npm run setup`

## Image storage

Images (bus photos, passenger avatars) go through `saveImage()` in `src/lib/storage`. Files are checked by size (4 MB)
and **real content type (magic bytes)**, never by file name.

- `STORAGE_DRIVER=local` (default): saved to `public/uploads/<folder>/<uuid>.<ext>` and served from `/uploads/...`.
  Fine for development; on serverless/ephemeral hosts use a cloud driver.
- `STORAGE_DRIVER=cloudinary`: set `CLOUDINARY_*` in `.env`. Implemented with Cloudinary's signed REST API but **not
  tested against a live account** here - try it with your credentials.
- `STORAGE_DRIVER=s3`: stub with step-by-step instructions in `src/lib/storage/s3.ts`.

Adding another provider = one file implementing `StorageDriver` (`upload`, `delete`) + one line in `storage/index.ts`.

## Things to know before going live

- **Payments are mocked** (`src/lib/payments.ts`): "Pay online" always succeeds, like the original prototype. Plug in
  PayHere/Stripe there.
- **SMS is a console stub** (`src/lib/sms.ts`). Plug in a gateway for OTP reset codes.
- Rate limiting is in-memory (single instance). Use Redis/Upstash if you run several instances.
- Set a strong `SESSION_SECRET` and `ADMIN_PASSWORD`; change the admin password under Admin → Settings.

## Security changes vs. the original

- Admin credential change now requires an admin session **and** the current password (was an open endpoint).
- Passenger password reset now needs an SMS one-time code (was "anyone who knows a phone number").
- No hard-coded `admin123`; the admin is created from `.env`.
- Booking totals are computed server-side (the client used to send `totalFare`), with seat-capacity checks in a transaction.
- Login/reset/register are rate-limited; sessions are signed, HttpOnly cookies; all inputs validated with zod.
