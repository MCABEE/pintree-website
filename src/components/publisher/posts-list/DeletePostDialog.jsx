"use client";

import { useRef, useState } from "react";

import { deleteNewsPost } from "@/utils/newsPublisher";

import { FormButtons, FormMessage } from "../page-roles/MemberFormParts";
import Modal from "../ui/Modal";

function consequence(post) {
  if (post.status === "PUBLISHED" && !post.removed) {
    return "It disappears from the Pintree feed right away, together with its likes and comments.";
  }
  if (post.status === "SCHEDULED") return "It will not be published at its scheduled time.";
  return "It will be removed from this list.";
}

/** Mounted while open. `onFailed(error)` returns true when it dealt with the error and closed the dialog. */
export default function DeletePostDialog({ post, onClose, onDone, onFailed }) {
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // blocks a double click before `busy` is rendered
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      await deleteNewsPost(post.id);
      onDone();
    } catch (failure) {
      if (onFailed(failure)) return;
      setError(failure.message);
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={post.headline ? "Delete this news post?" : "Delete this draft?"} maxWidth={440} dismissible={!busy}>
      <form onSubmit={submit} className="flex flex-col gap-4 mt-2">
        {post.headline ? (
          <p className="text-[14px] font-semibold text-[#131313] break-words">“{post.headline}”</p>
        ) : null}
        <p className="text-[14px] text-[#525252] leading-relaxed">{consequence(post)} You can’t undo this.</p>
        <FormMessage>{error}</FormMessage>
        <FormButtons onCancel={onClose} busy={busy} label="Delete" busyLabel="Deleting…" danger autoFocus />
      </form>
    </Modal>
  );
}
