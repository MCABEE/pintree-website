"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { MEMBER_ROLE_LABELS, fetchTeam } from "@/utils/newsPublisher";

import MemberAvatar from "../MemberAvatar";
import { usePublisher } from "../PublisherContext";
import { primaryButtonClass } from "../posts/PostFormParts";
import MIcon from "../ui/MIcon";
import { useToast } from "../ui/Toast";
import EditMemberModal from "./EditMemberModal";
import InviteMemberModal from "./InviteMemberModal";
import RemoveMemberDialog from "./RemoveMemberDialog";
import TransferOwnershipModal from "./TransferOwnershipModal";
import { ROLE_INFO } from "./roles";

const ROLE_TONES = {
  OWNER: "bg-[#204654] text-white border-[#204654]",
  ADMIN: "bg-[#204654]/10 text-[#204654] border-[#204654]/20",
  EDITOR: "bg-[#F5F5F5] text-[#525252] border-[#E5E5E5]",
};

const rowButton =
  "h-8 px-2.5 text-xs font-medium rounded-lg border transition-colors inline-flex items-center justify-center cursor-pointer whitespace-nowrap";
const plainRowButton = `${rowButton} bg-white border-[#E5E5E5] text-[#202020] hover:bg-neutral-50 shadow-sm`;
const dangerRowButton = `${rowButton} bg-white border-[#BA1A1A]/30 text-[#BA1A1A] hover:bg-[#BA1A1A]/5`;

function formatDate(value, timeZone) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone });
}

/** "Joined 3 Jan 2027", "Invited by Asha on 2 Jan 2027", "Declined the invitation" */
function statusText(member, timeZone) {
  if (member.status === "DECLINED") return "Declined the invitation";
  if (member.status === "INVITED") {
    const by = member.invitedBy ? ` by ${member.invitedBy.name}` : "";
    return `Invited${by} on ${formatDate(member.invitedAt, timeZone)}`;
  }
  return member.joinedAt ? `Joined ${formatDate(member.joinedAt, timeZone)}` : "";
}

function MemberRow({ member, timeZone, children }) {
  return (
    <li className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-4">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <MemberAvatar name={member.name} photoUrl={member.photoUrl} />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[14px] font-bold text-[#131313] break-words min-w-0">{member.name}</span>
            {member.isYou ? <span className="text-[12px] text-[#777777]">(You)</span> : null}
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${ROLE_TONES[member.role] || ROLE_TONES.EDITOR}`}
            >
              {MEMBER_ROLE_LABELS[member.role] || member.role}
            </span>
          </div>
          <div className="text-[12px] text-[#777777] break-words">
            {[member.handle ? `@${member.handle}` : "", member.title].filter(Boolean).join(" · ")}
          </div>
          <div className="text-[12px] text-[#777777]">{statusText(member, timeZone)}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:justify-end pl-14 sm:pl-0">{children}</div>
    </li>
  );
}

function Section({ title, count, children }) {
  return (
    <section className="w-full rounded-2xl bg-white border border-[#E5E5E5] shadow-sm overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 py-4 border-b border-[#E5E5E5]">
        <h2 className="text-[18px] font-bold text-[#202020] tracking-tight">{title}</h2>
        <span className="px-2 py-0.5 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] text-[12px] text-[#525252] font-medium">
          {count}
        </span>
      </div>
      <ul className="divide-y divide-[#E5E5E5]">{children}</ul>
    </section>
  );
}

/** Page Roles: who may use this news account, their roles, and open invitations. */
export default function PageRolesView() {
  const { me, reloadMe, setActiveMember } = usePublisher();
  const { showToast } = useToast();
  const [team, setTeam] = useState({ status: "loading", data: null, error: "" });
  // { type: "invite", member? } | { type: "edit" | "remove", member } | { type: "transfer" }
  const [dialog, setDialog] = useState(null);
  const latest = useRef(0);

  /** 401: back to login. 403: the person is no longer confirmed, or their role changed. /me shows which. */
  const checkAccess = useCallback(
    (error) => {
      if (error.status === 401 || error.status === 403) reloadMe();
    },
    [reloadMe],
  );

  const load = useCallback(
    async ({ quiet = false } = {}) => {
      const id = ++latest.current;
      if (!quiet) setTeam({ status: "loading", data: null, error: "" });
      try {
        const data = await fetchTeam();
        if (id === latest.current) setTeam({ status: "ready", data, error: "" });
      } catch (error) {
        if (id !== latest.current) return;
        checkAccess(error);
        // After a change the old list is wrong, so the error replaces it.
        setTeam({ status: "error", data: null, error: error.message });
      }
    },
    [checkAccess],
  );

  useEffect(() => {
    load();
  }, [load]);

  const closeDialog = () => setDialog(null);

  /** The dialog shows the message itself; a refusal also means this list may be out of date. */
  const onFailed = (error) => {
    checkAccess(error);
    if (dialog?.type !== "invite" && [403, 404, 409].includes(error.status)) load({ quiet: true });
  };

  const onInvited = (member) => {
    closeDialog();
    showToast(`Invitation sent to ${member.name}.`, "success", "They join once they accept in the Pintree app.");
    load({ quiet: true });
  };

  const onEdited = (member) => {
    closeDialog();
    showToast("Changes saved.");
    if (member.isYou) reloadMe();
    load({ quiet: true });
  };

  const onRemoved = (member) => {
    closeDialog();
    if (member.isYou) {
      setActiveMember(null);
      return;
    }
    showToast(member.status === "ACTIVE" ? `${member.name} was removed.` : "Invitation removed.");
    load({ quiet: true });
  };

  const onTransferred = (data, newOwner) => {
    closeDialog();
    latest.current += 1; // a list still loading is older than this answer
    setTeam({ status: "ready", data, error: "" });
    showToast(`${newOwner.name} is now the owner.`, "success", "You are now an Admin.");
    reloadMe();
  };

  const members = team.data?.members ?? [];
  const active = members.filter((member) => member.status === "ACTIVE");
  const invitations = members.filter((member) => member.status !== "ACTIVE");
  const { manageMembers, transferOwnership } = team.data?.permissions ?? {};
  const others = active.filter((member) => !member.isYou);

  const editButton = (member) => (
    <button
      type="button"
      aria-label={`Edit ${member.name}`}
      onClick={() => setDialog({ type: "edit", member })}
      className={plainRowButton}
    >
      Edit
    </button>
  );
  const removeButton = (member, label, description) => (
    <button
      type="button"
      aria-label={description}
      onClick={() => setDialog({ type: "remove", member })}
      className={dangerRowButton}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-col w-full gap-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] sm:text-[30px] font-bold text-[#131313] tracking-tight leading-tight">Page Roles</h1>
          <p className="text-[14px] text-[#525252] leading-normal max-w-xl">
            Choose who can use this news account. Each person confirms it&apos;s them with a code from their own Pintree
            app.
          </p>
        </div>
        {manageMembers ? (
          <button type="button" onClick={() => setDialog({ type: "invite" })} className={`${primaryButtonClass} shrink-0`}>
            <MIcon name="person_add" />
            Invite Member
          </button>
        ) : null}
      </div>

      {team.status === "loading" ? (
        <div aria-busy="true" aria-label="Loading members" className="flex flex-col gap-3 animate-pulse">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-[76px] rounded-2xl bg-[#F5F5F5]" />
          ))}
        </div>
      ) : null}

      {team.status === "error" ? (
        <div className="rounded-2xl border border-[#E5E5E5] py-12 px-4 text-center">
          <p role="alert" className="text-[14px] text-[#BA1A1A]">
            {team.error}
          </p>
          <button type="button" onClick={() => load()} className={`${primaryButtonClass} mt-4`}>
            Try again
          </button>
        </div>
      ) : null}

      {team.status === "ready" ? (
        <>
          <Section title="Members" count={active.length}>
            {active.map((member) => {
              const isOwner = member.role === "OWNER";
              return (
                <MemberRow key={member.id} member={member} timeZone={me?.timeZone}>
                  {manageMembers && (!isOwner || member.isYou) ? editButton(member) : null}
                  {isOwner && member.isYou && transferOwnership && others.length > 0 ? (
                    <button type="button" onClick={() => setDialog({ type: "transfer" })} className={plainRowButton}>
                      Transfer ownership
                    </button>
                  ) : null}
                  {!isOwner && member.isYou ? removeButton(member, "Leave", "Leave this news account") : null}
                  {!isOwner && !member.isYou && manageMembers
                    ? removeButton(member, "Remove", `Remove ${member.name}`)
                    : null}
                </MemberRow>
              );
            })}
          </Section>

          {invitations.length > 0 ? (
            <Section title="Invitations" count={invitations.length}>
              {invitations.map((member) => {
                const declined = member.status === "DECLINED";
                return (
                  <MemberRow key={member.id} member={member} timeZone={me?.timeZone}>
                    {manageMembers ? (
                      <>
                        {declined && member.handle ? (
                          <button
                            type="button"
                            aria-label={`Invite ${member.name} again`}
                            onClick={() => setDialog({ type: "invite", member })}
                            className={plainRowButton}
                          >
                            Invite again
                          </button>
                        ) : null}
                        {!declined ? editButton(member) : null}
                        {declined
                          ? removeButton(member, "Remove", `Remove the invitation of ${member.name}`)
                          : removeButton(member, "Cancel invitation", `Cancel the invitation of ${member.name}`)}
                      </>
                    ) : null}
                  </MemberRow>
                );
              })}
            </Section>
          ) : null}

          <section aria-labelledby="role-help" className="rounded-2xl bg-[#FBF9F8] border border-[#E5E5E5] p-4 sm:p-5">
            <h2 id="role-help" className="text-[14px] font-bold text-[#202020]">
              What each access level can do
            </h2>
            <dl className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-4">
              {Object.entries(ROLE_INFO).map(([role, text]) => (
                <div key={role}>
                  <dt className="text-[13px] font-semibold text-[#131313]">{MEMBER_ROLE_LABELS[role]}</dt>
                  <dd className="text-[12px] text-[#525252] leading-relaxed mt-0.5">{text}</dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      ) : null}

      {dialog?.type === "invite" ? (
        <InviteMemberModal previous={dialog.member} onClose={closeDialog} onDone={onInvited} onFailed={onFailed} />
      ) : null}
      {dialog?.type === "edit" ? (
        <EditMemberModal member={dialog.member} onClose={closeDialog} onDone={onEdited} onFailed={onFailed} />
      ) : null}
      {dialog?.type === "remove" ? (
        <RemoveMemberDialog member={dialog.member} onClose={closeDialog} onDone={onRemoved} onFailed={onFailed} />
      ) : null}
      {dialog?.type === "transfer" ? (
        <TransferOwnershipModal members={others} onClose={closeDialog} onDone={onTransferred} onFailed={onFailed} />
      ) : null}
    </div>
  );
}
