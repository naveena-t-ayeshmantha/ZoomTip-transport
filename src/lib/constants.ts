export const ROLES = { PASSENGER: "PASSENGER", ADMIN: "ADMIN" } as const;
export type Role = (typeof ROLES)[keyof typeof ROLES];

export const BOOKING_STATUS = {
  VALID: "VALID",
  USED: "USED",
  CANCELLED: "CANCELLED",
} as const;

export const PAYMENT_STATUS = {
  PENDING: "PENDING",
  PAID: "PAID",
  FAILED: "FAILED",
} as const;

export const PAYMENT_METHOD = { ONLINE: "ONLINE", CASH: "CASH" } as const;
export type PaymentMethod = (typeof PAYMENT_METHOD)[keyof typeof PAYMENT_METHOD];

export const MAX_SEATS_PER_BOOKING = 6;
/** How many days ahead a passenger can book. */
export const BOOKING_WINDOW_DAYS = 7;
export const TICKET_QR_PREFIX = "ZT:";
