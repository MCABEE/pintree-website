"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { PUBLISHER_NAV, findNavItem } from "./publisherNav";
import MIcon from "./ui/MIcon";

/** `lockedNote` shows the menu without links, with that note above it (application not approved). */
export default function PublisherSidebar({ onNavigate, lockedNote = "" }) {
  const pathname = usePathname();
  const activeHref = findNavItem(pathname)?.href;

  return (
    <nav aria-label="Publisher dashboard" className="flex flex-col gap-6 font-jakarta">
      {lockedNote ? (
        <p className="mx-3 flex items-start gap-2 text-[12px] leading-4 text-[#4c4546]">
          <MIcon name="lock" size={16} />
          {lockedNote}
        </p>
      ) : null}
      {PUBLISHER_NAV.map((group) => (
        <div key={group.section}>
          <div className="px-3 mb-1 text-[12px] leading-4 font-semibold uppercase tracking-wider text-[#4c4546]">
            {group.section}
          </div>
          <div className="flex flex-col gap-1">
            {group.items.map((item) => {
              if (lockedNote) {
                return (
                  <span
                    key={item.href}
                    aria-disabled="true"
                    className="flex items-center gap-3 px-3 py-2 rounded-lg text-[14px] leading-5 font-medium text-[#A3A3A3] cursor-not-allowed"
                  >
                    <MIcon name={item.icon} />
                    <span>{item.label}</span>
                  </span>
                );
              }
              const active = item.href === activeHref;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 px-3 py-2 rounded-lg text-[14px] leading-5 transition-colors ${
                    active
                      ? "bg-[#204654]/10 text-[#204654] font-semibold"
                      : "text-[#4c4546] font-medium hover:bg-[#eae8e7] hover:text-[#1b1c1c]"
                  }`}
                >
                  <MIcon name={item.icon} className={active ? "text-[#204654]" : ""} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}
