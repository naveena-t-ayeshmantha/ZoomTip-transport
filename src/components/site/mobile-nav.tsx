"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";

export function MobileNav({ signedInHref }: { signedInHref: string | null }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <Button variant="ghost" size="icon" aria-label="Open menu" onClick={() => setOpen(true)}>
        <Menu className="size-5" />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>
              <Logo />
            </SheetTitle>
            <SheetDescription className="sr-only">Site navigation</SheetDescription>
          </SheetHeader>
          <nav className="flex flex-col gap-2 px-4" aria-label="Mobile">
            {signedInHref ? (
              <Link href={signedInHref} onClick={close} className={buttonVariants({ size: "lg" })}>
                Go to my dashboard
              </Link>
            ) : (
              <>
                <Link href="/register" onClick={close} className={buttonVariants({ size: "lg" })}>
                  Create passenger account
                </Link>
                <Link href="/login" onClick={close} className={buttonVariants({ variant: "outline", size: "lg" })}>
                  Passenger log in
                </Link>
                <Link href="/admin/login" onClick={close} className={buttonVariants({ variant: "ghost", size: "lg" })}>
                  Conductor log in
                </Link>
              </>
            )}
          </nav>
        </SheetContent>
      </Sheet>
    </>
  );
}
