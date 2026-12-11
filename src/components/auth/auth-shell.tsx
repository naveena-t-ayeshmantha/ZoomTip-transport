import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site/site-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AuthShell({
  title,
  description,
  children,
  footer,
  icon,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/40">
      <SiteHeader />
      <main className="relative flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <Card className="shadow-sm">
            <CardHeader className="items-center text-center">
              {icon && <div className="mb-2 grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">{icon}</div>}
              <CardTitle className="text-2xl font-semibold tracking-tight">{title}</CardTitle>
              {description && <CardDescription>{description}</CardDescription>}
            </CardHeader>
            <CardContent>{children}</CardContent>
          </Card>
          {footer && <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
