"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { fetchNewsSeries } from "@/utils/newsPublisher";

const DEBOUNCE_MS = 300;

/**
 * Active news series matching `search` (name or keyword), debounced, newest answer wins.
 * `loadMore()` appends the next page. `onAuthError(error)` gets a 401 and returns true if it handled it.
 */
export default function useSeriesSearch(search, { limit = 10, enabled = true, onAuthError } = {}) {
  const [state, setState] = useState({ status: "idle", items: [], total: 0, page: 0, totalPages: 0, error: "" });
  const requestId = useRef(0);
  const authRef = useRef(onAuthError);
  authRef.current = onAuthError;

  const load = useCallback(
    async (term, page) => {
      const id = ++requestId.current;
      setState((current) => ({ ...current, status: page > 1 ? "loading-more" : "loading", error: "" }));
      try {
        const data = await fetchNewsSeries({ search: term || undefined, status: "ACTIVE", page, limit });
        if (id !== requestId.current) return;
        setState((current) => ({
          status: "ready",
          items: page > 1 ? [...current.items, ...(data?.items || [])] : data?.items || [],
          total: data?.pagination?.total ?? 0,
          page: data?.pagination?.page ?? page,
          totalPages: data?.pagination?.totalPages ?? 0,
          error: "",
        }));
      } catch (error) {
        if (id !== requestId.current || authRef.current?.(error)) return;
        setState((current) => ({ ...current, status: "error", error: error.message }));
      }
    },
    [limit],
  );

  const term = search.trim();
  useEffect(() => {
    if (!enabled) return undefined;
    const timer = setTimeout(() => load(term, 1), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [enabled, term, load]);

  const loadMore = useCallback(() => {
    if (state.page < state.totalPages && state.status === "ready") load(term, state.page + 1);
  }, [load, state.page, state.status, state.totalPages, term]);

  const retry = useCallback(() => load(term, 1), [load, term]);

  return { ...state, loadMore, retry, hasMore: state.page < state.totalPages };
}
