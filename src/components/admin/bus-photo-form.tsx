"use client";

import { useActionState } from "react";
import { Camera } from "lucide-react";
import { updateBusPhotoAction } from "@/actions/admin";
import { useActionToast } from "@/components/forms/use-action-toast";

/** Picking a file submits immediately. */
export function BusPhotoForm({ busId }: { busId: string }) {
  const [state, action, pending] = useActionState(updateBusPhotoAction, null);
  useActionToast(state);
  return (
    <form action={action}>
      <input type="hidden" name="busId" value={busId} />
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-within:ring-3 focus-within:ring-ring/50">
        <Camera className="size-3.5" /> {pending ? "Uploading…" : "Change photo"}
        <input
          type="file"
          name="image"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          disabled={pending}
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        />
      </label>
    </form>
  );
}
