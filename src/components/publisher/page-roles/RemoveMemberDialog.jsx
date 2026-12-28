"use client";

import { useRef, useState } from "react";

import { removeMember } from "@/utils/newsPublisher";

import Modal from "../ui/Modal";
import { FormButtons, FormMessage } from "./MemberFormParts";

function copyFor(member) {
  if (member.isYou) {
    return {
      title: "Leave this news account?",
      body: "You will stop being a member. Only the owner or an admin can invite you again. Your posts keep your name.",
      confirm: "Leave",
      busy: "Leaving…",
    };
  }
  if (member.status === "INVITED") {
    return {
      title: "Cancel this invitation?",
      body: `${member.name} can no longer accept it.`,
      confirm: "Cancel invitation",
      busy: "Cancelling…",
    };
  }
  if (member.status === "DECLINED") {
    return {
      title: "Remove this invitation?",
      body: `${member.name} declined it. This only removes it from the list.`,
      confirm: "Remove",
      busy: "Removing…",
    };
  }
  return {
    title: `Remove ${member.name}?`,
    body: `${member.name} stops being a member right away. Their posts stay and keep their name.`,
    note: "If they know this account's password, change it too.",
    confirm: "Remove member",
    busy: "Removing…",
  };
}

/** Mounted while open: remove a member, take back an invitation, or leave. */
export default function RemoveMemberDialog({ member, onClose, onDone, onFailed }) {
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // blocks a double click before `busy` is rendered
  const [error, setError] = useState("");
  const copy = copyFor(member);

  const submit = async (event) => {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      await removeMember(member.id);
      onDone(member);
    } catch (failure) {
      onFailed(failure);
      setError(failure.message);
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={copy.title} maxWidth={440} dismissible={!busy}>
      <form onSubmit={submit} className="flex flex-col gap-4 mt-2">
        <p className="text-[14px] text-[#525252] leading-relaxed">{copy.body}</p>
        {copy.note ? (
          <p className="text-[13px] text-[#B45309] bg-[#FFF8E6] border border-[#FDE68A] rounded-lg px-3 py-2">{copy.note}</p>
        ) : null}
        <FormMessage>{error}</FormMessage>
        <FormButtons onCancel={onClose} busy={busy} label={copy.confirm} busyLabel={copy.busy} danger autoFocus />
      </form>
    </Modal>
  );
}
