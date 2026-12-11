import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, LogIn } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/validation";

export const metadata: Metadata = { title: "Passenger log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "ADMIN" ? "/admin" : "/dashboard");

  const sp = await searchParams;
  const next = typeof sp.next === "string" ? safeNext(sp.next, "") : "";

  return (
    <AuthShell
      icon={<LogIn className="size-5" />}
      title="Welcome back"
      description="Log in to book seats and track your bus."
      footer={
        <>
          New here?{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {sp.reset && (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-lg bg-success px-3 py-2 text-sm text-success-foreground">
          <CircleCheck className="size-4" /> Password updated. Log in with your new password.
        </p>
      )}
      <LoginForm variant="passenger" next={next || undefined} />
      <p className="mt-4 text-center text-sm">
        <Link href="/reset-password" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Forgot password?
        </Link>
      </p>
    </AuthShell>
  );
}
