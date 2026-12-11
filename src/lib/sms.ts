import "server-only";

/**
 * SMS gateway placeholder. Replace the body with Twilio / Dialog / Notify.lk
 * etc. In development the message is printed to the server console so you can
 * copy the one-time code.
 */
export async function sendSms(to: string, message: string): Promise<void> {
  if (process.env.NODE_ENV !== "production") {
    console.log(`\n[sms → ${to}] ${message}\n`);
    return;
  }
  // TODO: call your SMS provider here.
  console.warn("sendSms called but no SMS provider is configured.");
}
