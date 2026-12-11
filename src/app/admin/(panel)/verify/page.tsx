import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { VerifyTicket } from "@/components/admin/verify-ticket";

export const metadata: Metadata = { title: "Verify tickets" };

export default function VerifyPage() {
  return (
    <>
      <PageHeader title="Verify tickets" description="Scan a passenger's QR code or enter their OTP, then board them." />
      <div className="mx-auto max-w-xl">
        <VerifyTicket />
      </div>
    </>
  );
}
