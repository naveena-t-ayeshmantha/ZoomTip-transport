"use client";

import { useActionState } from "react";
import { registerAction } from "@/actions/auth";
import { FormField } from "@/components/forms/form-field";
import { PasswordField } from "@/components/forms/password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/components/forms/use-action-toast";

export function RegisterForm() {
  const [state, action] = useActionState(registerAction, null);
  useActionToast(state);
  const e = state?.errors;
  const v = state?.values;

  return (
    <form action={action} className="space-y-4" noValidate>
      <FormField label="Full name" name="name" autoComplete="name" defaultValue={v?.name} required errors={e?.name} />
      <FormField
        label="Phone number"
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="077 123 4567"
        defaultValue={v?.phone}
        hint="Your OTP and password-reset codes are sent here."
        required
        errors={e?.phone}
      />
      <FormField label="Username" name="username" autoComplete="username" autoCapitalize="none" defaultValue={v?.username} required errors={e?.username} />
      <PasswordField label="Password" name="password" autoComplete="new-password" hint="At least 8 characters." required errors={e?.password} />
      <SubmitButton className="h-10 w-full" pendingText="Creating account…">
        Create account
      </SubmitButton>
    </form>
  );
}
