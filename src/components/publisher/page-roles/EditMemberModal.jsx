"use client";

import { useRef, useState } from "react";

import { updateMember } from "@/utils/newsPublisher";

import Modal from "../ui/Modal";
import { FormButtons, FormMessage, OrgRoleField, RoleChoice } from "./MemberFormParts";
import { fieldErrorsOf, orgRoleErrors, titleOf, toOrgRole } from "./roles";

/** Mounted while open. The owner's role is fixed here, so only their role in the organisation is shown. */
export default function EditMemberModal({ member, onClose, onDone, onFailed }) {
  const isOwner = member.role === "OWNER";
  const [role, setRole] = useState(member.role);
  const [orgRole, setOrgRole] = useState(() => toOrgRole(member.title));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // blocks a double click before `busy` is rendered

  const roleChanged = role !== member.role;
  const newTitle = titleOf(orgRole);
  const titleChanged = newTitle !== (member.title ?? null);

  const submit = async (event) => {
    event.preventDefault();
    if (sending.current) return;
    // Someone without a saved role can still get other access; a changed role must be complete.
    const found = titleChanged ? orgRoleErrors(orgRole) : {};
    if (Object.keys(found).length) {
      setErrors(found);
      document.getElementById(found.title ? "member-org-role" : "member-other-role")?.focus();
      return;
    }
    sending.current = true;
    setBusy(true);
    setErrors({});
    try {
      onDone(
        await updateMember(member.id, {
          ...(roleChanged ? { role } : {}),
          ...(titleChanged ? { title: newTitle } : {}),
        }),
      );
    } catch (error) {
      onFailed(error);
      setErrors(fieldErrorsOf(error, ["title"]));
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Edit ${member.name}`} maxWidth={500} dismissible={!busy}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5 mt-5">
        <OrgRoleField
          value={orgRole}
          onChange={(next) => {
            setOrgRole(next);
            setErrors({});
          }}
          disabled={busy}
          errors={errors}
          autoFocus={isOwner}
        />
        {isOwner ? null : <RoleChoice value={role} onChange={setRole} disabled={busy} />}
        {member.isYou && role === "EDITOR" && roleChanged ? (
          <p className="text-[13px] text-[#B45309] bg-[#FFF8E6] border border-[#FDE68A] rounded-lg px-3 py-2">
            As an Editor you can no longer manage members, so you can&apos;t change this back yourself.
          </p>
        ) : null}
        <FormMessage>{errors.form}</FormMessage>
        <FormButtons
          onCancel={onClose}
          busy={busy}
          disabled={!roleChanged && !titleChanged}
          label="Save Changes"
          busyLabel="Saving…"
        />
      </form>
    </Modal>
  );
}
