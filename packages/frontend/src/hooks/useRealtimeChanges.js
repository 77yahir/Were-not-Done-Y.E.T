import { useEffect, useRef } from "react";
import { supabase } from "../lib/supabaseClient";

// Subscribe to authorized database inserts.
// Existing API requests remain responsible for loading data.
export function useRealtimeChanges({
  table,
  filter,
  enabled = true,
  onChange
}) {
  const callbackRef = useRef(onChange);

  useEffect(() => {
    callbackRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!enabled || !table) {
      return;
    }

    const channel = supabase
      .channel(`realtime-${table}-${crypto.randomUUID()}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table,
          ...(filter ? { filter } : {})
        },
        (payload) => {
          callbackRef.current?.(payload);
        }
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          callbackRef.current?.();
        }

        if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT"
        ) {
          console.warn(
            `Realtime connection issue: ${table}`,
            status
          );
        }
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [table, filter, enabled]);
}
