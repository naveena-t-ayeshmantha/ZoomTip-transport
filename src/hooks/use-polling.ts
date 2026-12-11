"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Polls a JSON endpoint while the tab is visible. Replaces the old bg.js
 * setInterval loop (which re-wrote innerHTML every 3s even when hidden).
 */
export function usePolling<T>(url: string, initial: T, intervalMs = 5000) {
  const [data, setData] = useState<T>(initial);
  const [updatedAt, setUpdatedAt] = useState<number>(() => Date.now());
  const [error, setError] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function tick() {
      if (document.hidden || inFlight.current) return;
      inFlight.current = true;
      try {
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const json = (await res.json()) as T;
        if (!cancelled) {
          setData(json);
          setUpdatedAt(Date.now());
          setError(false);
        }
      } catch {
        if (!cancelled) setError(true);
      } finally {
        inFlight.current = false;
      }
    }

    const id = setInterval(tick, intervalMs);
    const onVisible = () => !document.hidden && tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [url, intervalMs]);

  return { data, updatedAt, error };
}
