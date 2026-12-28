"use client";

import { useId } from "react";

import MIcon from "./MIcon";
import useDialogFocus from "./useDialogFocus";

/**
 * Centered dialog with a dimmed backdrop and a close button.
 * `onClose` runs on Esc, the close button and a backdrop click; pass `dismissible={false}` while busy.
 */
export default function Modal({ open, onClose, title, children, maxWidth = 460, dismissible = true, labelledBy }) {
  const close = () => {
    if (dismissible) onClose?.();
  };
  const dialogRef = useDialogFocus(open, close);
  const fallbackId = useId();
  const titleId = labelledBy || `${fallbackId}-title`;

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 font-jakarta"
      style={{ backgroundColor: "rgba(0, 0, 0, 0.45)" }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-full mx-4 bg-white rounded-2xl border border-[#E5E5E5] p-6 flex flex-col max-h-[90vh] overflow-y-auto outline-none"
        style={{
          maxWidth,
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
        }}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={close}
          disabled={!dismissible}
          className="absolute top-5 right-5 p-1 rounded-lg text-[#737373] hover:text-[#171717] hover:bg-[#F5F5F5] transition-colors cursor-pointer inline-flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <MIcon name="close" size={20} />
        </button>
        {title ? (
          <h3 id={titleId} className="text-[18px] font-bold text-[#171717] tracking-tight leading-snug pr-8">
            {title}
          </h3>
        ) : null}
        {children}
      </div>
    </div>
  );
}
