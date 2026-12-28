"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { clearAuthSession } from "@/utils/auth";
import { MEMBER_ROLE_LABELS } from "@/utils/newsPublisher";

import { initialsOf } from "./initials";
import MemberAvatar from "./MemberAvatar";
import SwitchMemberModal from "./member-login/SwitchMemberModal";
import { usePublisher } from "./PublisherContext";
import MIcon from "./ui/MIcon";
import { useToast } from "./ui/Toast";

const boxButton =
  "h-9 w-9 flex items-center justify-center rounded-lg bg-[#262626] border border-white/10 hover:bg-[#333333] transition-colors cursor-pointer text-white/90 hover:text-white shrink-0";

export default function PublisherTopBar({ onOpenMenu }) {
  const { me } = usePublisher();
  const { showToast } = useToast();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const logOut = () => {
    clearAuthSession();
    router.replace("/login");
  };

  const name = me?.publicationName || "Your publication";
  const member = me?.activeMember;
  const roleLabel = member ? MEMBER_ROLE_LABELS[member.role] || member.role : "";

  return (
    <header className="fixed top-0 left-0 right-0 h-[72px] bg-[#1b1b1b] text-white z-50 font-jakarta">
      <div className="max-w-[1280px] mx-auto h-full px-4 xl:px-0 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {onOpenMenu ? (
            <button type="button" aria-label="Open menu" onClick={onOpenMenu} className={`${boxButton} lg:hidden`}>
              <MIcon name="menu" />
            </button>
          ) : null}
          <Link href="/publisher" aria-label="Pintree publisher dashboard" className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/Group-1410097144.svg" alt="Pintree" className="h-7 w-auto object-contain" />
          </Link>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Notifications"
            className={boxButton}
            onClick={() => showToast("Notifications are coming soon.", "info")}
          >
            <MIcon name="notifications" />
          </button>
          <Link href="/support" aria-label="Help and support" className={boxButton}>
            <MIcon name="help" />
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={member ? `Account menu, ${member.name}, ${roleLabel}` : `Account menu, ${name}`}
              onClick={() => setMenuOpen((open) => !open)}
              className="h-9 rounded-lg bg-[#262626] border border-white/10 hover:bg-[#333333] transition-colors cursor-pointer px-2 flex items-center gap-2.5 shrink-0 text-left"
            >
              {member ? (
                <MemberAvatar name={member.name} photoUrl={member.photoUrl} className="w-7 h-7 text-[10px]" />
              ) : (
                <span className="w-7 h-7 overflow-hidden shrink-0 bg-[#303030] rounded-full flex items-center justify-center text-[10px] font-semibold">
                  {me?.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={me.logoUrl} alt="" className="w-full h-full object-cover rounded-full" />
                  ) : (
                    initialsOf(name)
                  )}
                </span>
              )}
              <span className="hidden sm:flex flex-col justify-center min-w-0 max-w-[160px] pr-0.5">
                <span className="font-semibold text-white leading-tight truncate text-[11px]">{member?.name || name}</span>
                <span className="text-[11px] text-[#A3A3A3] leading-tight">{roleLabel || "News account"}</span>
              </span>
              <span className="flex items-center justify-center pl-1.5 border-l border-white/10 text-white/80 h-full">
                <MIcon name="expand_more" />
              </span>
            </button>

            {menuOpen ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-[#E5E5E5] shadow-lg py-1.5 text-[#131313]"
              >
                <div className="px-3.5 py-2 border-b border-[#F0F0F0] mb-1">
                  <div className="text-[13px] font-semibold truncate">{name}</div>
                  {me?.handle ? <div className="text-[12px] text-[#777777] truncate">@{me.handle}</div> : null}
                </div>
                {member ? (
                  <>
                    <div className="px-3.5 py-2">
                      <div className="text-[11px] text-[#777777]">Using the account</div>
                      <div className="text-[13px] font-medium truncate">{member.name}</div>
                      <div className="text-[12px] text-[#777777]">{roleLabel}</div>
                    </div>
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        setSwitchOpen(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] hover:bg-[#F5F5F5] cursor-pointer"
                    >
                      <MIcon name="switch_account" className="text-[#777777]" />
                      Switch member
                    </button>
                  </>
                ) : null}
                <Link
                  role="menuitem"
                  href="/"
                  className="flex items-center gap-2.5 px-3.5 py-2 text-[13px] hover:bg-[#F5F5F5]"
                >
                  <MIcon name="home" className="text-[#777777]" />
                  Pintree home
                </Link>
                <button
                  role="menuitem"
                  type="button"
                  onClick={logOut}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2 text-[13px] text-[#BA1A1A] hover:bg-[#FEF2F2] cursor-pointer"
                >
                  <MIcon name="logout" />
                  Log out
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <SwitchMemberModal open={switchOpen} onClose={() => setSwitchOpen(false)} />
    </header>
  );
}
