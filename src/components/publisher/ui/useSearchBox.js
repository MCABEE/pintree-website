"use client";

import { useEffect, useRef, useState } from "react";

const DEBOUNCE_MS = 300;

/**
 * A search box whose term is kept in the page address. `query` is the term in the address; `onSearch(term)`
 * writes a new one, a moment after typing stops. Returns `[text, setText, clear]`.
 */
export default function useSearchBox(query, onSearch) {
  const [text, setText] = useState(query);
  const pushed = useRef(query); // last term this box wrote to the address

  useEffect(() => {
    const term = text.trim();
    if (term === query) return undefined;
    const timer = setTimeout(() => {
      pushed.current = term;
      onSearch(term);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text, query, onSearch]);

  // Keep the box in step when the address changes from outside (back/forward). Our own writes are
  // skipped, or text typed while the address was updating would be overwritten.
  useEffect(() => {
    if (query === pushed.current) return;
    pushed.current = query;
    setText(query);
  }, [query]);

  /** Empties the box; the caller writes the address itself, together with its other changes. */
  const clear = () => {
    pushed.current = "";
    setText("");
  };

  return [text, setText, clear];
}
