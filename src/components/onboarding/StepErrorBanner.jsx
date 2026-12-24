"use client";

import { useEffect, useRef } from "react";
import Icon from "./Icon";

/** Error banner shown above a step's bottom bar; scrolls into view when a new message appears. */
export default function StepErrorBanner({ message }) {
  const ref = useRef(null);

  useEffect(() => {
    if (message && ref.current) {
      ref.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [message]);

  if (!message) return null;

  return (
    <div
      ref={ref}
      role="alert"
      className="flex items-start gap-3 p-4 rounded-xl bg-error-container text-on-error-container border border-error/20 text-body-md font-body-md font-medium"
    >
      <Icon name="error" className="text-error text-[20px] shrink-0 mt-0.5" />
      <span className="flex-1">{message}</span>
    </div>
  );
}
