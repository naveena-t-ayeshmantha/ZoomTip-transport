import type { Metadata } from "next";
import { ProfileForm } from "@/components/passenger/profile-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePassenger } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requirePassenger();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
      <Card>
        <CardHeader>
          <CardTitle>Your details</CardTitle>
          <CardDescription>@{user.username}</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm name={user.name} phone={user.phone ?? ""} avatarUrl={user.avatarUrl} />
        </CardContent>
      </Card>
    </div>
  );
}
