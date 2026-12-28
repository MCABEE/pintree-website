"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

import MIcon from "./MIcon";

const ToastContext = createContext({ showToast: () => {} });

const TONES = {
  success: { bg: "bg-[#16A34A]", icon: "check" },
  error: { bg: "bg-[#DC2626]", icon: "priority_high" },
  info: { bg: "bg-[#204654]", icon: "info" },
};

const HIDE_AFTER_MS = 4000;

/** Bottom-right toast stack. `showToast(message, tone?, description?)` with tone success | error | info. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id));
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
  }, []);

  const showToast = useCallback(
    (message, tone = "success", description = "") => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-2), { id, message, tone, description }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), HIDE_AFTER_MS),
      );
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="fixed bottom-6 right-6 z-[70] flex flex-col items-end gap-2 font-jakarta pointer-events-none"
      >
        {toasts.map((toast) => {
          const tone = TONES[toast.tone] || TONES.success;
          return (
            <div
              key={toast.id}
              className="pointer-events-auto bg-white border border-[#E5E5E5] rounded-xl shadow-lg px-4 py-3 flex items-center gap-3 max-w-sm"
            >
              <span className={`w-5 h-5 rounded-full ${tone.bg} flex items-center justify-center shrink-0`}>
                <MIcon name={tone.icon} size={14} className="text-white" />
              </span>
              <span className="flex flex-col">
                <span className={`text-[12px] text-[#171717] ${toast.description ? "font-semibold" : "font-medium"}`}>
                  {toast.message}
                </span>
                {toast.description ? <span className="text-[11px] text-[#777777]">{toast.description}</span> : null}
              </span>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => dismiss(toast.id)}
                className="ml-1 text-[#A3A3A3] hover:text-[#525252] cursor-pointer"
              >
                <MIcon name="close" size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
