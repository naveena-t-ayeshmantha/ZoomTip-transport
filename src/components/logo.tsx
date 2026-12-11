import Link from "next/link";
import { cn } from "@/lib/utils";

/** Traffic-light dots from the original brand + wordmark. */
export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 font-semibold tracking-tight", className)}>
      <span aria-hidden className="flex gap-1 rounded-full bg-foreground px-1.5 py-1.5">
        <span className="size-2 rounded-full bg-brand-red" />
        <span className="size-2 rounded-full bg-brand-amber" />
        <span className="size-2 rounded-full bg-brand-live" />
      </span>
      <span className="text-lg">
        Zoom<span className="text-primary">TIP</span>
      </span>
    </Link>
  );
}
