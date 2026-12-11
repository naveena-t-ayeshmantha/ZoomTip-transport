"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import type { ActionState } from "@/lib/action-state";

/**
 * Pops a toast whenever a Server Action returns a new result.
 * Pass `onSuccess` to reset forms / close dialogs.
 */
export function useActionToast(state: ActionState<unknown>, opts?: { onSuccess?: () => void; silentSuccess?: boolean; silentError?: boolean }) {
  useEffect(() => {
    if (!state?.message) return;
    if (state.ok) {
      if (!opts?.silentSuccess) toast.success(state.message);
      opts?.onSuccess?.();
    } else if (!opts?.silentError) {
      toast.error(state.message);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);
}
