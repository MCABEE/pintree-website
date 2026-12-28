"use client";

import Link from "next/link";

import { MEMBER_ROLE_LABELS } from "@/utils/newsPublisher";

import MemberAvatar from "../MemberAvatar";
import MIcon from "../ui/MIcon";

const retryButton =
  "px-4 py-2 text-sm font-medium text-white bg-[#204654] hover:bg-[#183642] rounded-lg shadow-sm transition-colors cursor-pointer";

export default function MemberPicker({ publicationName, list, sendingTo, error, onPick, onRetry }) {
  const isEmpty = list.status === "ready" && list.members.length === 0;

  return (
    <>
      {publicationName ? <p className="text-[13px] font-semibold text-[#525252] mb-1">{publicationName}</p> : null}
      <h1 className="text-[22px] font-bold text-[#131313] leading-snug">Who is using this account?</h1>
      {isEmpty ? null : (
        <p className="text-[14px] text-[#525252] mt-2 leading-relaxed">
          Choose your name. We&apos;ll send a code to your own Pintree app to confirm it&apos;s you.
        </p>
      )}

      {error ? (
        <p role="alert" className="mt-4 rounded-lg bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#BA1A1A]">
          {error}
        </p>
      ) : null}

      {list.status === "loading" ? (
        <div aria-busy="true" aria-label="Loading members" className="mt-5 flex flex-col gap-2 animate-pulse">
          {[0, 1, 2].map((row) => (
            <div key={row} className="h-[68px] rounded-xl bg-[#F5F5F5]" />
          ))}
        </div>
      ) : null}

      {list.status === "error" ? (
        <div className="mt-5">
          <p role="alert" className="text-[14px] text-[#BA1A1A] mb-3">
            {list.error}
          </p>
          <button type="button" onClick={onRetry} className={retryButton}>
            Try again
          </button>
        </div>
      ) : null}

      {isEmpty ? (
        <div className="mt-3">
          <p className="text-[14px] text-[#525252] leading-relaxed mb-4">
            No one is set up to use this account yet. Contact Pintree support to add the owner.
          </p>
          <div className="flex gap-3">
            <Link href="/support" className={retryButton}>
              Contact support
            </Link>
            <button
              type="button"
              onClick={onRetry}
              className="px-4 py-2 text-sm font-medium text-[#404040] border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] transition-colors cursor-pointer"
            >
              Check again
            </button>
          </div>
        </div>
      ) : null}

      {list.members.length > 0 ? (
        <ul className="mt-5 flex flex-col gap-2 max-h-[420px] overflow-y-auto">
          {list.members.map((member) => (
            <li key={member.id}>
              <button
                type="button"
                onClick={() => onPick(member)}
                disabled={Boolean(sendingTo)}
                className="w-full flex items-center gap-3 rounded-xl border border-[#E5E5E5] px-3 py-3 text-left hover:border-[#204654] hover:bg-[#204654]/5 transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-60"
              >
                <MemberAvatar name={member.name} photoUrl={member.photoUrl} />
                <span className="flex-1 min-w-0">
                  <span className="block truncate text-[14px] font-semibold text-[#131313]">{member.name}</span>
                  <span className="block truncate text-[12px] text-[#777777]">
                    {[MEMBER_ROLE_LABELS[member.role] || member.role, member.title].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {sendingTo === member.id ? (
                  <span className="text-[12px] text-[#525252]">Sending code…</span>
                ) : (
                  <MIcon name="chevron_right" size={20} className="text-[#A3A3A3]" />
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
