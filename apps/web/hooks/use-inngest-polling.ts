import type { InngestRunResponse } from "@repo/inngest-types";
import { useCallback, useEffect, useRef, useState } from "react";

interface PollingOptions {
  interval?: number; // milliseconds between polls (default: 2000)
  timeout?: number; // max time to poll in milliseconds (default: 60000)
}

interface PollingState {
  data: InngestRunResponse | null;
  error: string | null;
  isPolling: boolean;
}

export function useInngestPolling() {
  const [state, setState] = useState<PollingState>({
    data: null,
    error: null,
    isPolling: false,
  });

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setState((prev) => ({ ...prev, isPolling: false }));
  }, []);

  const startPolling = useCallback(
    async (
      runId: string,
      onComplete?: (data: InngestRunResponse) => void,
      options: PollingOptions = {}
    ) => {
      const { interval = 2000, timeout = 60000 } = options;

      // Stop any existing polling
      stopPolling();

      // Reset state
      setState({
        data: null,
        error: null,
        isPolling: true,
      });

      // Set up timeout
      timeoutRef.current = setTimeout(() => {
        stopPolling();
        setState((prev) => ({
          ...prev,
          error: "Polling timeout - function may still be running",
          isPolling: false,
        }));
      }, timeout);

      // Poll function
      const poll = async () => {
        try {
          const response = await fetch(
            `http://localhost:8000/api/inngest/runs/${runId}`
          );

          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          const data: InngestRunResponse = await response.json();

          setState((prev) => ({ ...prev, data }));

          // Check if run is complete
          if (
            data.status === "Completed" ||
            data.status === "Failed" ||
            data.status === "Cancelled" ||
            data.status === "error"
          ) {
            stopPolling();

            if (data.status === "Completed" && onComplete) {
              onComplete(data);
            } else if (data.status === "Failed" || data.status === "error") {
              setState((prev) => ({
                ...prev,
                error: data.error || "Function execution failed",
                isPolling: false,
              }));
            }
          }
        } catch (err) {
          stopPolling();
          setState({
            data: null,
            error: err instanceof Error ? err.message : "Unknown error",
            isPolling: false,
          });
        }
      };

      // Start polling immediately
      poll();

      // Then poll at intervals
      intervalRef.current = setInterval(poll, interval);
    },
    [stopPolling]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopPolling();
    };
  }, [stopPolling]);

  return {
    ...state,
    startPolling,
    stopPolling,
  };
}
