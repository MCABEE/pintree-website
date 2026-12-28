"use client";

import { useState } from "react";

import { leaveMember } from "@/utils/newsPublisher";

import { usePublisher } from "../PublisherContext";
import Modal from "../ui/Modal";

/** Confirms first: switching closes the page, and the next person needs a code from their own app. */
export default function SwitchMemberModal({ open, onClose }) {
  const { me, setActiveMember, reloadMe } = usePublisher();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const close = () => {
    setError("");
    onClose();
  };

  const confirm = async () => {
    setBusy(true);
    setError("");
    try {
      await leaveMember();
      setActiveMember(null);
    } catch (failure) {
      setBusy(false);
      setError(failure.message);
      if (failure.status === 401 || failure.status === 403) reloadMe();
    }
  };

  return (
    <Modal open={open} onClose={close} title="Switch member?" maxWidth={420} dismissible={!busy}>
      <p className="mt-2 text-[14px] text-[#525252] leading-relaxed">
        {me?.activeMember?.name} will stop using this account in this browser. The next person will need a code from
        their own Pintree app. Changes you haven&apos;t saved will be lost.
      </p>
      {error ? (
        <p role="alert" className="mt-3 text-[13px] text-[#BA1A1A]">
          {error}
        </p>
      ) : null}
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={close}
          disabled={busy}
          className="px-4 py-2 text-sm font-medium text-[#404040] border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] cursor-pointer disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="button"
          data-autofocus
          onClick={confirm}
          disabled={busy}
          className="px-4 py-2 text-sm font-medium text-white bg-[#204654] hover:bg-[#183642] rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-wait"
        >
          {busy ? "Switching…" : "Switch member"}
        </button>
      </div>
    </Modal>
  );
}
