"use client";

import { useActionState, useRef } from "react";
import { updateCredentialsAction } from "@/actions/admin";
import { FormField } from "@/components/forms/form-field";
import { PasswordField } from "@/components/forms/password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/components/forms/use-action-toast";

export function CredentialsForm({ username }: { username: string }) {
  const [state, action] = useActionState(updateCredentialsAction, null);
  const ref = useRef<HTMLFormElement>(null);
  useActionToast(state, { onSuccess: () => ref.current?.reset() });
  const e = state?.errors;

  return (
    <form ref={ref} action={action} className="space-y-4" noValidate>
      <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" required errors={e?.currentPassword} />
      <FormField
        label="New username (optional)"
        name="newUsername"
        autoComplete="off"
        autoCapitalize="none"
        placeholder={username}
        defaultValue={state?.values?.newUsername}
        errors={e?.newUsername}
      />
      <PasswordField label="New password (optional)" name="newPassword" autoComplete="new-password" hint="At least 8 characters." errors={e?.newPassword} />
      <SubmitButton className="h-10" pendingText="Saving…">
        Save changes
      </SubmitButton>
    </form>
  );
}
