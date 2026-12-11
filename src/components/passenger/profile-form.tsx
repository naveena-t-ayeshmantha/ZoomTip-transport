"use client";

import { useActionState, useState } from "react";
import { Camera } from "lucide-react";
import { updateProfileAction } from "@/actions/passenger";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/components/forms/use-action-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function ProfileForm({ name, phone, avatarUrl }: { name: string; phone: string; avatarUrl: string | null }) {
  const [state, action] = useActionState(updateProfileAction, null);
  const [preview, setPreview] = useState<string | null>(null);
  useActionToast(state);

  return (
    <form action={action} className="space-y-6">
      <div className="flex items-center gap-5">
        <label className="group relative cursor-pointer rounded-full focus-within:ring-3 focus-within:ring-ring/50">
          <Avatar className="size-20">
            {(preview ?? avatarUrl) && <AvatarImage src={preview ?? avatarUrl ?? undefined} alt="Your photo" />}
            <AvatarFallback className="text-xl">{name.slice(0, 1).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="absolute inset-0 grid place-items-center rounded-full bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
            <Camera className="size-5" />
          </span>
          <input
            type="file"
            name="avatar"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              setPreview(file ? URL.createObjectURL(file) : null);
            }}
          />
        </label>
        <div className="text-sm">
          <p className="font-medium">Profile photo</p>
          <p className="text-muted-foreground">JPG, PNG, WebP or GIF · max 4 MB</p>
          {state?.errors?.avatar?.[0] && <p role="alert" className="mt-1 text-xs font-medium text-destructive">{state.errors.avatar[0]}</p>}
        </div>
      </div>

      <FormField label="Full name" name="name" defaultValue={state?.values?.name ?? name} autoComplete="name" required errors={state?.errors?.name} />
      <FormField label="Phone number" name="phone" type="tel" defaultValue={state?.values?.phone ?? phone} autoComplete="tel" required errors={state?.errors?.phone} />
      <SubmitButton className="h-10" pendingText="Saving…">
        Save changes
      </SubmitButton>
    </form>
  );
}
