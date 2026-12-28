"use client";

import Link from "next/link";

import MIcon from "./ui/MIcon";
import { useToast } from "./ui/Toast";

const actionCard =
  "flex items-center gap-3 p-4 rounded-xl border border-[#E5E5E5] bg-white hover:border-[#204654]/40 hover:bg-[#FBF9F8] transition-colors shadow-sm text-left cursor-pointer";

function QuickAction({ icon, title, body, ...props }) {
  const content = (
    <>
      <span className="w-10 h-10 rounded-lg bg-[#204654]/10 text-[#204654] flex items-center justify-center shrink-0">
        <MIcon name={icon} size={20} />
      </span>
      <span className="flex flex-col min-w-0">
        <span className="text-[14px] font-semibold text-[#131313]">{title}</span>
        <span className="text-[12px] text-[#777777]">{body}</span>
      </span>
    </>
  );
  return props.href ? (
    <Link className={actionCard} {...props}>
      {content}
    </Link>
  ) : (
    <button type="button" className={actionCard} {...props}>
      {content}
    </button>
  );
}

/** Phase 1 overview: quick actions. Stats arrive with analytics. */
export default function OverviewView() {
  const { showToast } = useToast();
  const soon = () => showToast("News publishing is coming soon.", "info");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-[30px] font-bold text-[#131313] tracking-tight leading-tight">Dashboard</h1>
        <p className="text-[14px] text-[#525252]">An overview of your publication on Pintree.</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-[16px] font-bold text-[#202020]">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <QuickAction icon="post_add" title="Create News Post" body="Write an article or share a video" onClick={soon} />
          <QuickAction icon="layers" title="Create News Series" body="Group related stories together" onClick={soon} />
          <QuickAction
            icon="folder"
            title="Manage Categories"
            body="Choose the categories you cover"
            href="/publisher/categories"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-dashed border-[#D4D4D4] bg-[#FBF9F8] p-8 text-center">
        <div className="mx-auto w-10 h-10 rounded-full bg-white border border-[#E5E5E5] text-[#204654] flex items-center justify-center mb-3">
          <MIcon name="insights" size={20} />
        </div>
        <h2 className="text-[15px] font-semibold text-[#131313]">Your stats will appear here</h2>
        <p className="text-[13px] text-[#777777] mt-1">
          Reach, views and post performance show up once you start publishing.
        </p>
      </section>
    </div>
  );
}
