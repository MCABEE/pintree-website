"use client";

import { useRef, useState } from "react";

import { MEMBER_ROLE_LABELS, transferOwnership } from "@/utils/newsPublisher";

import { inputClass } from "../posts/PostFormParts";
import MIcon from "../ui/MIcon";
import Modal from "../ui/Modal";
import { FormButtons, FormMessage } from "./MemberFormParts";

/** Mounted while open. `members`: active members other than the owner. */
export default function TransferOwnershipModal({ members, onClose, onDone, onFailed }) {
  const [memberId, setMemberId] = useState("");
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // blocks a double click before `busy` is rendered
  const [error, setError] = useState("");
  const chosen = members.find((member) => member.id === memberId);

  const submit = async (event) => {
    event.preventDefault();
    if (sending.current || !chosen) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      onDone(await transferOwnership(chosen.id), chosen);
    } catch (failure) {
      onFailed(failure);
      setError(failure.message);
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Transfer Ownership" maxWidth={480} dismissible={!busy}>
      <form onSubmit={submit} className="flex flex-col gap-4 mt-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="new-owner" className="text-[14px] font-medium text-[#333333]">
            New owner
          </label>
          <div className="relative flex items-center">
            <select
              id="new-owner"
              data-autofocus
              value={memberId}
              disabled={busy}
              onChange={(event) => setMemberId(event.target.value)}
              className={`${inputClass(false)} h-11 px-3.5 pr-10 appearance-none cursor-pointer`}
            >
              <option value="">Choose a member</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({MEMBER_ROLE_LABELS[member.role] || member.role})
                </option>
              ))}
            </select>
            <MIcon name="expand_more" size={20} className="text-[#777777] absolute right-3 pointer-events-none" />
          </div>
        </div>
        <p className="text-[13px] text-[#B45309] bg-[#FFF8E6] border border-[#FDE68A] rounded-lg px-3 py-2 leading-relaxed">
          {chosen ? chosen.name : "The new owner"} gets full control of this news account, and you become an Admin. Only{" "}
          {chosen ? "they" : "the new owner"} can give ownership back.
        </p>
        <FormMessage>{error}</FormMessage>
        <FormButtons
          onCancel={onClose}
          busy={busy}
          disabled={!chosen}
          label="Transfer Ownership"
          busyLabel="Transferring…"
          danger
        />
      </form>
    </Modal>
  );
}
