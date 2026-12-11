/** Shape returned by every form Server Action (consumed with useActionState). */
export type ActionState<T = undefined> = {
  ok: boolean;
  message?: string;
  errors?: Record<string, string[] | undefined>;
  /**
   * The submitted (non-secret) field values. React 19 resets uncontrolled
   * forms after an action runs, so forms re-apply these as `defaultValue`
   * and the user doesn't lose what they typed when validation fails.
   */
  values?: Record<string, string>;
  data?: T;
} | null;

export function fail(
  message: string,
  errors?: Record<string, string[] | undefined>,
  values?: Record<string, string>,
): ActionState<never> {
  return { ok: false, message, errors, values };
}

export function succeed<T = undefined>(message?: string, data?: T): ActionState<T> {
  return { ok: true, message, data };
}

/** Copy the named text fields out of a FormData (never pass password fields). */
export function pick(formData: FormData, ...keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, String(formData.get(k) ?? "")]));
}
