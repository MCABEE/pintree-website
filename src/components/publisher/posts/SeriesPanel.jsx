"use client";

import { useEffect, useRef, useState } from "react";

import MIcon from "../ui/MIcon";
import { FieldError } from "./PostFormParts";
import { postsCountLabel, relativeTime } from "./newsPostForm";
import useSeriesSearch from "./useSeriesSearch";

const QUICK_RESULTS = 3;

/** "Select Existing Series": quick search (top 3), Advanced Search, Create New Series, the chosen chip. */
export default function SeriesPanel({ selected, onSelect, onClear, onOpenFind, onOpenCreate, error, onAuthError, disabled }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const results = useSeriesSearch(query, { limit: QUICK_RESULTS, enabled: open, onAuthError });

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const choose = (series) => {
    onSelect(series);
    setQuery("");
    setOpen(false);
  };

  return (
    <div id="seriesId" className="flex flex-col gap-2.5 pt-4 border-t border-[#E5E5E5]">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <label htmlFor="series-search-input" className="text-[13px] font-medium text-[#131313]">
          Select Existing Series <span className="text-[#EF4444]">*</span>
        </label>
        <span className="text-[12px] text-[#777777]">Connect this story to an active coverage series</span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onOpenFind}
          disabled={disabled}
          className="h-9 px-3.5 rounded-lg border border-[#E5E5E5] bg-white hover:bg-[#F7F7F7] text-[13px] font-medium text-[#131313] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <MIcon name="tune" size={18} className="text-[#525252]" />
          Advanced Search
        </button>
        <button
          type="button"
          onClick={onOpenCreate}
          disabled={disabled}
          className="h-9 px-3.5 rounded-lg border border-[#E5E5E5] bg-white hover:bg-[#F7F7F7] text-[13px] font-medium text-[#131313] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <MIcon name="add" size={18} className="text-[#525252]" />
          Create New Series
        </button>
      </div>

      <div ref={wrapperRef} className="relative w-full flex flex-col gap-2 mt-1">
        <div
          className={`flex items-center w-full h-10 px-3 rounded-lg border bg-white transition-colors focus-within:ring-2 focus-within:ring-[#204654]/15 ${
            error ? "border-[#DC2626]" : "border-[#E5E5E5] focus-within:border-[#204654]"
          }`}
        >
          <MIcon name="search" size={18} className="text-[#777777] shrink-0" />
          <input
            id="series-search-input"
            type="text"
            value={query}
            disabled={disabled}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
            placeholder="Search news series by title..."
            autoComplete="off"
            role="combobox"
            aria-expanded={open}
            aria-controls="series-search-results"
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? "seriesId-error" : undefined}
            className="w-full h-full px-2.5 bg-transparent text-[13px] text-[#131313] placeholder:text-[#A3A3A3] outline-none"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-[#777777] hover:text-[#131313] cursor-pointer p-0.5">
              <MIcon name="close" size={16} />
            </button>
          ) : null}
        </div>

        {open ? (
          <div
            id="series-search-results"
            role="listbox"
            className="absolute top-11 left-0 right-0 z-20 bg-white border border-[#E5E5E5] rounded-xl shadow-lg overflow-hidden divide-y divide-[#F0F0F0]"
          >
            {results.status === "loading" || results.status === "idle" ? (
              <div className="px-4 py-3 text-[13px] text-[#777777] flex items-center gap-2">
                <MIcon name="progress_activity" size={16} className="animate-spin" /> Searching…
              </div>
            ) : results.status === "error" ? (
              <div className="px-4 py-3 text-[13px] text-[#DC2626] flex items-center justify-between gap-2">
                <span>{results.error}</span>
                <button type="button" onClick={results.retry} className="text-[#204654] font-medium cursor-pointer">
                  Retry
                </button>
              </div>
            ) : results.items.length === 0 ? (
              <div className="px-4 py-3 text-[13px] text-[#777777]">
                {query.trim() ? "No active series match your search." : "You have no active news series yet."}{" "}
                <button type="button" onClick={onOpenCreate} className="text-[#204654] font-medium cursor-pointer">
                  Create one
                </button>
              </div>
            ) : (
              results.items.map((series) => {
                const isSelected = selected?.id === series.id;
                return (
                  <button
                    key={series.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => choose(series)}
                    className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isSelected ? "bg-[#204654]/[0.06]" : "bg-white hover:bg-[#F7F7F7]"
                    }`}
                  >
                    <span className="flex flex-col gap-0.5 min-w-0">
                      <span className={`text-[14px] font-medium truncate ${isSelected ? "text-[#204654]" : "text-[#131313]"}`}>
                        {series.name}
                      </span>
                      <span className="text-[12px] text-[#777777]">
                        {postsCountLabel(series.postsCount)} · Updated {relativeTime(series.updatedAt)}
                      </span>
                    </span>
                    {isSelected ? (
                      <MIcon name="check_circle" size={18} className="text-[#204654] shrink-0" />
                    ) : (
                      <span className="text-[12px] font-medium text-[#777777] px-2.5 py-1 rounded-full border border-[#E5E5E5] shrink-0">
                        Select
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        ) : null}

        {selected ? (
          <div className="flex items-center gap-2 py-0.5">
            <span className="text-[12px] text-[#777777]">Selected:</span>
            <span className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-[#204654]/[0.08] text-[#204654] text-[12px] font-semibold">
              <span>{selected.name}</span>
              <button
                type="button"
                onClick={onClear}
                disabled={disabled}
                aria-label={`Remove ${selected.name}`}
                className="text-[#204654] hover:text-[#131313] cursor-pointer p-0.5 inline-flex"
              >
                <MIcon name="close" size={14} />
              </button>
            </span>
          </div>
        ) : null}
      </div>
      <FieldError id="seriesId-error" message={error} />
    </div>
  );
}
