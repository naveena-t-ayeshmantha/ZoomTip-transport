"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { FieldShell } from "./form-field";
import { Input } from "@/components/ui/input";

export function PasswordField({
  label,
  name,
  errors,
  hint,
  ...props
}: Omit<ComponentProps<typeof Input>, "id" | "type"> & { label: string; name: string; errors?: string[]; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <FieldShell id={name} label={label} errors={errors} hint={hint}>
      <div className="relative">
        <Input
          id={name}
          name={name}
          type={show ? "text" : "password"}
          className="pr-10"
          aria-invalid={errors?.length ? true : undefined}
          aria-describedby={errors?.length ? `${name}-error` : undefined}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          aria-pressed={show}
          className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </FieldShell>
  );
}
