"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Loads one part of the page, so a problem in one part does not empty the others.
 * `loader` must be memoised; a new one loads again and keeps the old data on screen meanwhile.
 * Returns `{ status: 'loading'|'refreshing'|'ready'|'error', data, error, reload }`.
 */
export default function useSection(loader) {
  const [state, setState] = useState({ status: "loading", data: null, error: "" });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const id = ++latest.current;
    setState((current) => ({ status: current.data ? "refreshing" : "loading", data: current.data, error: "" }));
    try {
      const data = await loader();
      if (id === latest.current) setState({ status: "ready", data, error: "" });
    } catch (error) {
      if (id === latest.current) setState({ status: "error", data: null, error: error.message });
    }
  }, [loader]);

  useEffect(() => {
    reload();
    return () => {
      latest.current += 1; // a newer loader, or the page closed: ignore a late answer
    };
  }, [reload]);

  return { ...state, reload };
}
