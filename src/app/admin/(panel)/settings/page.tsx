import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { CredentialsForm } from "@/components/admin/credentials-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const admin = await requireAdmin();
  return (
    <>
      <PageHeader title="Settings" description="Your conductor account." />
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle className="text-lg">Admin credentials</CardTitle>
          <CardDescription>
            Signed in as <strong>@{admin.username}</strong>. Confirm your current password to change your username or password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CredentialsForm username={admin.username} />
        </CardContent>
      </Card>
    </>
  );
}
