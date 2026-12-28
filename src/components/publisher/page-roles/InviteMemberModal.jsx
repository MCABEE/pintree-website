"use client";

import { useRef, useState } from "react";

import { inviteMember } from "@/utils/newsPublisher";

import { FieldError, inputClass } from "../posts/PostFormParts";
import Modal from "../ui/Modal";
import { FormButtons, FormMessage, OrgRoleField, RoleChoice } from "./MemberFormParts";
import { ASSIGNABLE_ROLES, fieldErrorsOf, orgRoleErrors, titleOf, toOrgRole } from "./roles";

/** Mounted while open. `previous` is someone who declined and is invited again. */
export default function InviteMemberModal({ previous, onClose, onDone, onFailed }) {
  const [handle, setHandle] = useState(previous?.handle ?? "");
  const [role, setRole] = useState(ASSIGNABLE_ROLES.includes(previous?.role) ? previous.role : "EDITOR");
  const [orgRole, setOrgRole] = useState(() => toOrgRole(previous?.title));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const sending = useRef(false); // blocks a double click before `busy` is rendered

  const submit = async (event) => {
    event.preventDefault();
    if (sending.current) return;
    const cleanHandle = handle.trim().replace(/^@/, "");
    const found = { ...(cleanHandle ? {} : { handle: "Enter their Pintree handle" }), ...orgRoleErrors(orgRole) };
    if (Object.keys(found).length) {
      setErrors(found);
      const first = found.handle ? "member-handle" : found.title ? "member-org-role" : "member-other-role";
      document.getElementById(first)?.focus();
      return;
    }
    sending.current = true;
    setBusy(true);
    setErrors({});
    try {
      onDone(await inviteMember({ handle: cleanHandle, role, title: titleOf(orgRole) }));
    } catch (error) {
      onFailed(error);
      setErrors(fieldErrorsOf(error, ["handle", "title"]));
      sending.current = false;
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Invite Member" maxWidth={500} dismissible={!busy}>
      <p className="text-[13px] text-[#666666] leading-relaxed mt-1">
        They get an invitation in their own Pintree app and join once they accept.
      </p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5 mt-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="member-handle" className="text-[14px] font-medium text-[#333333]">
            Pintree handle <span className="text-[#EF4444]">*</span>
          </label>
          <div className="relative">
            <span aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-[#777777]">
              @
            </span>
            <input
              id="member-handle"
              type="text"
              data-autofocus
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
              value={handle}
              maxLength={101}
              disabled={busy}
              onChange={(event) => {
                setHandle(event.target.value.replace(/^\s*@/, ""));
                setErrors((current) => ({ ...current, handle: "" }));
              }}
              placeholder="ashamenon"
              aria-required="true"
              aria-invalid={Boolean(errors.handle) || undefined}
              aria-describedby={errors.handle ? "member-handle-error" : undefined}
              className={`${inputClass(Boolean(errors.handle))} h-11 pl-8 pr-3.5`}
            />
          </div>
          <FieldError id="member-handle-error" message={errors.handle} />
        </div>
        <OrgRoleField
          value={orgRole}
          onChange={(next) => {
            setOrgRole(next);
            setErrors((current) => ({ ...current, title: "", otherTitle: "" }));
          }}
          disabled={busy}
          errors={errors}
        />
        <RoleChoice value={role} onChange={setRole} disabled={busy} />
        <FormMessage>{errors.form}</FormMessage>
        <FormButtons onCancel={onClose} busy={busy} label="Send Invitation" busyLabel="Sending…" />
      </form>
    </Modal>
  );
}
