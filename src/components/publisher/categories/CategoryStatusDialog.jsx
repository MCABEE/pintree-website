"use client";

import Modal from "../ui/Modal";
import MIcon from "../ui/MIcon";

const COPY = {
  activate: {
    title: "Activate Category?",
    verb: "activate",
    icon: "check_circle",
    iconTone: "bg-[#F0FDF4] text-[#16A34A] border-[#DCFCE7]",
    dot: "bg-[#204654]",
    points: [
      "This category will become available when creating new news posts.",
      "You can use it for future news publishing.",
    ],
    confirm: "Activate Category",
    busy: "Activating…",
    confirmTone: "bg-[#204654] hover:bg-[#183642]",
  },
  deactivate: {
    title: "Deactivate Category?",
    verb: "deactivate",
    icon: "pause_circle",
    iconTone: "bg-[#FEF2F2] text-[#DC2626] border-[#FEE2E2]",
    dot: "bg-[#9CA3AF]",
    points: [
      "This category will no longer be available when creating new news posts.",
      "Previously published posts will remain unchanged.",
      "Historical post counts and analytics will be preserved.",
    ],
    confirm: "Deactivate Category",
    busy: "Deactivating…",
    confirmTone: "bg-[#DC2626] hover:bg-[#B91C1C]",
  },
};

/** Confirmation for switching a category on or off. `action` is "activate" | "deactivate". */
export default function CategoryStatusDialog({ category, action, busy, error, onConfirm, onClose }) {
  const copy = COPY[action] || COPY.activate;

  return (
    <Modal open={Boolean(category)} onClose={onClose} dismissible={!busy} title={null} labelledBy="category-status-title">
      <div className={`w-11 h-11 rounded-full border flex items-center justify-center mb-4 ${copy.iconTone}`}>
        <MIcon name={copy.icon} size={24} />
      </div>
      <h3 id="category-status-title" className="text-[18px] font-bold text-[#171717] tracking-tight leading-snug">
        {copy.title}
      </h3>
      <p className="text-[14px] text-[#525252] mt-1 leading-normal">
        Are you sure you want to {copy.verb} <span className="font-semibold text-[#171717]">{category?.name}</span> for
        your publication?
      </p>

      <ul className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-xl p-3.5 mt-4 space-y-2">
        {copy.points.map((point) => (
          <li key={point} className="flex items-start gap-2.5">
            <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${copy.dot}`} />
            <span className="text-[12px] text-[#525252] leading-relaxed">{point}</span>
          </li>
        ))}
      </ul>

      {error ? (
        <p role="alert" className="mt-4 text-[13px] text-[#BA1A1A] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
          {error}
        </p>
      ) : null}

      <div className="flex items-center justify-end gap-3 mt-6">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="px-4 py-2 text-sm font-medium text-[#404040] bg-white border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] transition-colors cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
        <button
          type="button"
          data-autofocus
          onClick={onConfirm}
          disabled={busy}
          className={`px-4 py-2 text-sm font-medium text-white rounded-lg shadow-sm transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait ${copy.confirmTone}`}
        >
          {busy ? copy.busy : copy.confirm}
        </button>
      </div>
    </Modal>
  );
}
