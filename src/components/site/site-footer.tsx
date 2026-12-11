import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-center text-sm text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
        <Logo className="text-foreground" />
        <p>&copy; {new Date().getFullYear()} ZoomTIP. Pay first, board without waiting.</p>
      </div>
    </footer>
  );
}
