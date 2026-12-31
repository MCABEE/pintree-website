"use client";

import Link from "next/link";
import { useState } from "react";

import { fetchActiveCategories } from "@/utils/newsPublisher";

import CreateSeriesModal from "../posts/CreateSeriesModal";
import MIcon from "../ui/MIcon";
import { useToast } from "../ui/Toast";

/** A link when it has `href`, otherwise a button. */
function ActionCard({ icon, title, body, primary = false, ...props }) {
  const className = `w-full text-left flex items-center justify-between p-4 rounded-lg transition-all shadow-sm cursor-pointer min-h-[76px] ${
    primary ? "bg-[#204654] text-white hover:opacity-95" : "bg-white border border-[#E5E5E5] text-[#131313] hover:border-neutral-400"
  }`;
  const content = (
    <>
      <span className="flex items-center gap-3.5 min-w-0">
        <span className={`w-10 h-10 rounded flex items-center justify-center shrink-0 ${primary ? "bg-white/10" : "bg-[#F5F5F5]"}`}>
          <MIcon name={icon} size={20} />
        </span>
        <span className="flex flex-col min-w-0">
          <span className="font-semibold text-[15px] leading-tight truncate">{title}</span>
          <span className={`text-[13px] leading-normal truncate ${primary ? "text-white/80" : "text-[#777777]"}`}>{body}</span>
        </span>
      </span>
      <MIcon name="arrow_forward" size={20} className={`shrink-0 ml-2 ${primary ? "" : "text-[#525252]"}`} />
    </>
  );
  return props.href ? (
    <Link className={className} {...props}>
      {content}
    </Link>
  ) : (
    <button type="button" className={className} {...props}>
      {content}
    </button>
  );
}

export default function QuickActions() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState(null); // the series popup is open while this is set
  const [opening, setOpening] = useState(false);

  const openSeries = async () => {
    setOpening(true);
    try {
      setCategories((await fetchActiveCategories()) || []);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setOpening(false);
    }
  };

  return (
    <section aria-labelledby="quick-actions-title" className="flex flex-col gap-4 w-full">
      <h2 id="quick-actions-title" className="text-[22px] font-semibold text-[#131313] tracking-tight leading-tight">
        Quick Actions
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full">
        <ActionCard primary icon="note_add" title="Create News Post" body="Write and publish a new story" href="/publisher/posts/new" />
        <ActionCard icon="layers" title="Create News Series" body="Group related coverage" onClick={openSeries} disabled={opening} />
        <ActionCard icon="folder" title="Manage Categories" body="Organise editorial beats" href="/publisher/categories" />
      </div>
      <CreateSeriesModal
        open={Boolean(categories)}
        categories={categories || []}
        onClose={() => setCategories(null)}
        onCreated={() => {
          setCategories(null);
          showToast("News series created successfully.");
        }}
      />
    </section>
  );
}
