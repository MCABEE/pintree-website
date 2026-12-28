"use client";

import { useEffect, useState } from "react";

import MIcon from "../ui/MIcon";
import Modal from "../ui/Modal";
import { secondaryButtonClass } from "./PostFormParts";
import { postsCountLabel, relativeTime } from "./newsPostForm";
import useSeriesSearch from "./useSeriesSearch";

const PAGE_SIZE = 10;

function lastPostLabel(value) {
  if (!value) return "No posts yet";
  const text = relativeTime(value);
  return `Last post: ${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

/** "Find a News Series": search active series by name or keyword, then Select. */
export default function FindSeriesModal({ open, onClose, selectedId, onSelect, onAuthError }) {
  const [query, setQuery] = useState("");
  const results = useSeriesSearch(query, { limit: PAGE_SIZE, enabled: open, onAuthError });

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} title="Find a News Series" maxWidth={620}>
      <p className="text-[14px] text-[#666666] leading-relaxed mt-1">Search and select an existing news series for this story.</p>

      <div className="flex items-center w-full h-11 px-3.5 rounded-xl border border-[#E5E5E5] bg-white mt-5 focus-within:border-[#204654] focus-within:ring-2 focus-within:ring-[#204654]/15">
        <MIcon name="search" size={20} className="text-[#777777] shrink-0" />
        <input
          type="text"
          data-autofocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search series by name or keyword..."
          aria-label="Search series by name or keyword"
          className="w-full h-full px-2.5 bg-transparent text-[14px] text-[#131313] placeholder:text-[#A3A3A3] outline-none"
        />
        {query ? (
          <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-[#777777] hover:text-[#131313] cursor-pointer p-0.5">
            <MIcon name="close" size={16} />
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex flex-col border border-[#E5E5E5] rounded-xl overflow-hidden min-h-[120px] max-h-[420px] overflow-y-auto">
        {results.status === "loading" || results.status === "idle" ? (
          Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="p-4 flex flex-col gap-2 animate-pulse border-b border-[#F0F0F0] last:border-0">
              <div className="h-4 w-1/2 rounded bg-[#EDEDED]" />
              <div className="h-3 w-1/4 rounded bg-[#F3F3F3]" />
              <div className="h-3 w-2/3 rounded bg-[#F3F3F3]" />
            </div>
          ))
        ) : results.status === "error" ? (
          <div className="p-6 text-center flex flex-col items-center gap-2">
            <span className="text-[13px] text-[#DC2626]">{results.error}</span>
            <button type="button" onClick={results.retry} className={secondaryButtonClass}>
              Try again
            </button>
          </div>
        ) : results.items.length === 0 ? (
          <div className="p-6 text-center text-[13px] text-[#777777]">
            {query.trim() ? "No active series match your search." : "You have no active news series yet."}
          </div>
        ) : (
          <ul className="divide-y divide-[#E5E5E5]">
            {results.items.map((series) => {
              const isSelected = selectedId === series.id;
              return (
                <li
                  key={series.id}
                  className={`p-4 flex items-center justify-between gap-4 transition-colors ${
                    isSelected ? "bg-[#204654]/[0.06]" : "bg-white hover:bg-[#F7F7F7]"
                  }`}
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-[16px] font-semibold text-[#131313] truncate">{series.name}</span>
                    {series.category?.name ? (
                      <span className="text-[13px] font-semibold text-[#204654]">{series.category.name}</span>
                    ) : null}
                    {series.keywords?.length ? (
                      <span className="text-[13px] text-[#777777]">Keywords: {series.keywords.join(", ")}</span>
                    ) : null}
                    <span className="text-[13px] text-[#777777]">
                      {postsCountLabel(series.postsCount)} · {lastPostLabel(series.lastPostAt)}
                    </span>
                  </div>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#204654] text-white text-[13px] font-semibold shrink-0">
                      <MIcon name="check" size={16} />
                      Selected
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelect(series)}
                      className="px-3.5 py-1.5 rounded-lg border border-[#E5E5E5] hover:border-[#204654] hover:text-[#204654] bg-white text-[13px] font-medium text-[#131313] cursor-pointer shrink-0 transition-colors"
                    >
                      Select
                    </button>
                  )}
                </li>
              );
            })}
            {results.hasMore ? (
              <li className="p-3 flex justify-center">
                <button
                  type="button"
                  onClick={results.loadMore}
                  disabled={results.status === "loading-more"}
                  className="text-[13px] font-medium text-[#204654] hover:underline cursor-pointer disabled:opacity-60"
                >
                  {results.status === "loading-more" ? "Loading…" : "Show more"}
                </button>
              </li>
            ) : null}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#E5E5E5]">
        <span className="text-[13px] text-[#777777]">
          {results.status === "ready" || results.status === "loading-more"
            ? `Showing ${results.items.length} of ${results.total} active news series`
            : "\u00a0"}
        </span>
        <button type="button" onClick={onClose} className={secondaryButtonClass}>
          Close
        </button>
      </div>
    </Modal>
  );
}
