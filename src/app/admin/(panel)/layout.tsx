import { AdminBottomNav, AdminSidebar } from "@/components/admin/admin-nav";
import { Logo } from "@/components/logo";
import { Badge } from "@/components/ui/badge";
import { requireAdmin } from "@/lib/auth/session";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();

  return (
    <div className="min-h-dvh bg-background">
      <AdminSidebar name={admin.name} username={admin.username} />

      <div className="md:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card/95 px-4 backdrop-blur md:hidden">
          <Logo href="/admin" />
          <Badge variant="secondary">Conductor</Badge>
        </header>

        {/* extra bottom padding on phones so the tab bar never covers content */}
        <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 pb-24 sm:px-6 md:py-8 md:pb-10">{children}</main>
      </div>

      <AdminBottomNav name={admin.name} username={admin.username} />
    </div>
  );
}
