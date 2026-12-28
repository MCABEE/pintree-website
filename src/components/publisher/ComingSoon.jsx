"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { findNavItem } from "./publisherNav";
import MIcon from "./ui/MIcon";

/** Placeholder for dashboard pages that are not built yet. */
export default function ComingSoon() {
  const item = findNavItem(usePathname());
  const title = item?.label || "Page not found";

  return (
    <div className="rounded-2xl border border-[#E5E5E5] bg-white p-10 text-center shadow-sm">
      <div className="mx-auto w-12 h-12 rounded-full bg-[#204654]/10 text-[#204654] flex items-center justify-center mb-4">
        <MIcon name={item?.icon || "explore_off"} size={24} />
      </div>
      <h1 className="text-[22px] font-bold text-[#131313]">{title}</h1>
      <p className="text-[14px] text-[#525252] mt-2">
        {item ? "This section is coming soon." : "This page doesn't exist in your dashboard."}
      </p>
      <Link
        href="/publisher"
        className="inline-flex mt-6 px-4 py-2 text-sm font-medium text-white bg-[#204654] hover:bg-[#183642] rounded-lg shadow-sm transition-colors"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
