"use client";

import { useActionState } from "react";
import { KeyRound, Smartphone } from "lucide-react";
import { confirmResetAction, requestResetAction } from "@/actions/auth";
import { FormField } from "@/components/forms/form-field";
import { PasswordField } from "@/components/forms/password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/components/forms/use-action-toast";
import { Button } from "@/components/ui/button";

/** Step 1: ask for a code by SMS. Step 2: enter the code + new password. */
export function ResetForm() {
  const [requested, requestAction] = useActionState(requestResetAction, null);
  const [confirmed, confirmAction] = useActionState(confirmResetAction, null);
  useActionToast(requested);
  useActionToast(confirmed);

  const phone = requested?.ok ? requested.data?.phone : undefined;

  if (!phone) {
    return (
      <form action={requestAction} className="space-y-4" noValidate>
        <FormField
          label="Registered phone number"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="077 123 4567"
          required
          errors={requested?.errors?.phone}
        />
        <SubmitButton className="h-10 w-full" pendingText="Sending code…">
          <Smartphone className="size-4" /> Send reset code
        </SubmitButton>
      </form>
    );
  }

  return (
    <form action={confirmAction} className="space-y-4" noValidate>
      <input type="hidden" name="phone" value={phone} />
      <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
        If <strong className="text-foreground">{phone}</strong> is registered, we sent a 6-digit code. It expires in 10 minutes.
        {process.env.NODE_ENV !== "production" && (
          <span className="mt-1 block text-xs">Dev mode: the code is printed in the terminal running <code>npm run dev</code>.</span>
        )}
      </p>
      <FormField
        label="6-digit code"
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        className="font-mono tracking-[0.4em]"
        required
        errors={confirmed?.errors?.code}
      />
      <PasswordField label="New password" name="newPassword" autoComplete="new-password" required errors={confirmed?.errors?.newPassword} />
      <SubmitButton className="h-10 w-full" pendingText="Updating…">
        <KeyRound className="size-4" /> Update password
      </SubmitButton>
      <Button type="button" variant="ghost" className="w-full" onClick={() => window.location.reload()}>
        Use a different number
      </Button>
    </form>
  );
}
