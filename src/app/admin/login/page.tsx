import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Conductor log in" };

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user?.role === "ADMIN") redirect("/admin");

  return (
    <AuthShell
      icon={<ShieldCheck className="size-5" />}
      title="Conductor log in"
      description="Fleet, live location and ticket verification for ZoomTIP staff."
      footer="Forgot your credentials? Ask the system owner to run npm run admin:reset."
    >
      <LoginForm variant="admin" />
    </AuthShell>
  );
}
