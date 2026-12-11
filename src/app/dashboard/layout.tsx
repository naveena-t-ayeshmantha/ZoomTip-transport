import { Logo } from "@/components/logo";
import { PassengerBottomNav, PassengerTopNav } from "@/components/passenger/passenger-nav";
import { UserMenu } from "@/components/passenger/user-menu";
import { requirePassenger } from "@/lib/auth/session";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requirePassenger();

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="sticky top-0 z-40 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Logo href="/dashboard" />
            <PassengerTopNav />
          </div>
          <UserMenu name={user.name} username={user.username} avatarUrl={user.avatarUrl} profileHref="/dashboard/profile" />
        </div>
      </header>
      {/* extra bottom padding on phones so the tab bar never covers content */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-8">{children}</main>
      <PassengerBottomNav />
    </div>
  );
}
