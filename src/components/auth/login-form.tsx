"use client";

import { useActionState } from "react";
import { FormField } from "@/components/forms/form-field";
import { PasswordField } from "@/components/forms/password-input";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/components/forms/use-action-toast";
import { adminLoginAction, loginAction } from "@/actions/auth";

export function LoginForm({ variant, next }: { variant: "passenger" | "admin"; next?: string }) {
  const [state, action] = useActionState(variant === "admin" ? adminLoginAction : loginAction, null);
  useActionToast(state, { silentError: false });

  return (
    <form action={action} className="space-y-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <FormField
        label={variant === "admin" ? "Conductor username" : "Username"}
        name="username"
        autoComplete="username"
        autoCapitalize="none"
        defaultValue={state?.values?.username}
        required
        errors={state?.errors?.username}
      />
      <PasswordField label="Password" name="password" autoComplete="current-password" required errors={state?.errors?.password} />
      <SubmitButton className="h-10 w-full" pendingText="Signing in…">
        Log in
      </SubmitButton>
    </form>
  );
}
