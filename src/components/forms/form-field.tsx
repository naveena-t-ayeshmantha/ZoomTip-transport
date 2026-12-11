import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function FieldShell({
  id,
  label,
  errors,
  hint,
  children,
}: {
  id: string;
  label: ReactNode;
  errors?: string[];
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {errors?.[0] ? (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-destructive">
          {errors[0]}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/** Label + input + inline error, wired up for accessibility. */
export function FormField({
  label,
  name,
  fieldId,
  errors,
  hint,
  ...props
}: Omit<ComponentProps<typeof Input>, "id"> & {
  label: ReactNode;
  name: string;
  /** Element id, when the same field name appears in several forms on one page. Defaults to `name`. */
  fieldId?: string;
  errors?: string[];
  hint?: ReactNode;
}) {
  const id = fieldId ?? name;
  return (
    <FieldShell id={id} label={label} errors={errors} hint={hint}>
      <Input
        id={id}
        name={name}
        aria-invalid={errors?.length ? true : undefined}
        aria-describedby={errors?.length ? `${id}-error` : undefined}
        {...props}
      />
    </FieldShell>
  );
}
