"use client";

import { useActionState, useRef } from "react";
import { createRouteAction, updateRouteAction } from "@/actions/admin";
import { FormField } from "@/components/forms/form-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/components/forms/use-action-toast";

export function RouteForm() {
  const [state, action] = useActionState(createRouteAction, null);
  const ref = useRef<HTMLFormElement>(null);
  useActionToast(state, { onSuccess: () => ref.current?.reset() });
  const e = state?.errors;
  const v = state?.values;

  return (
    <form ref={ref} action={action} className="space-y-4" noValidate>
      <FormField label="Route name" name="name" placeholder="Negombo - Colombo" defaultValue={v?.name} required errors={e?.name} />
      <FormField
        label="Stops, in order"
        name="stops"
        placeholder="Negombo, Ja-Ela, Wattala, Colombo Fort"
        defaultValue={v?.stops}
        hint="Separate stops with commas. New stops are created automatically."
        required
        errors={e?.stops}
      />
      <SubmitButton className="h-10" pendingText="Creating...">
        Create route
      </SubmitButton>
    </form>
  );
}

/** Rename a route or change its stops. Buses parked at a removed stop go back to "Not started". */
export function RouteEditForm({ route }: { route: { id: string; name: string; stops: string[] } }) {
  const [state, action] = useActionState(updateRouteAction, null);
  useActionToast(state);
  const e = state?.errors;
  const v = state?.values;

  return (
    <form action={action} className="space-y-4 border-t pt-4" noValidate>
      <input type="hidden" name="routeId" value={route.id} />
      <FormField label="Route name" name="name" fieldId={`route-${route.id}-name`} defaultValue={v?.name ?? route.name} required errors={e?.name} />
      <FormField
        label="Stops, in order"
        name="stops"
        fieldId={`route-${route.id}-stops`}
        defaultValue={v?.stops ?? route.stops.join(", ")}
        hint="Separate stops with commas. The order is the order the bus travels."
        required
        errors={e?.stops}
      />
      <SubmitButton className="h-10" pendingText="Saving...">
        Save route
      </SubmitButton>
    </form>
  );
}
