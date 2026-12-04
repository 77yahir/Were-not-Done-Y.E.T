import {
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";

// Poll while the page is visible without overlapping requests.
export function usePolledData(fetchData, intervalMs) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const latestRequest = useRef(0);
  const inFlight = useRef(null);

  const reload = useCallback(() => {
    latestRequest.current += 1;
    const request = latestRequest.current;

    const pending = Promise.resolve()
      .then(fetchData)
      .then((result) => {
        if (request === latestRequest.current) {
          setData(result);
          setError(null);
        }
      })
      .catch((err) => {
        if (request === latestRequest.current) {
          setError(err);
        }

        console.error(err);
      })
      .finally(() => {
        if (inFlight.current === pending) {
          inFlight.current = null;
        }
      });

    inFlight.current = pending;

    return pending;
  }, [fetchData]);

  useEffect(() => {
    reload();

    function poll() {
      if (!document.hidden && !inFlight.current) {
        reload();
      }
    }

    const timer = setInterval(poll, intervalMs);

    document.addEventListener("visibilitychange", poll);

    return () => {
      clearInterval(timer);

      document.removeEventListener("visibilitychange", poll);

      latestRequest.current += 1;
      inFlight.current = null;
    };
  }, [reload, intervalMs]);

  return { data, error, reload };
}
