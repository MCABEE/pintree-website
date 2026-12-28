"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { fetchCategory } from "@/utils/newsPublisher";

import Modal from "../ui/Modal";
import MIcon from "../ui/MIcon";
import CategoryStatusPill from "./CategoryStatusPill";

function Chips({ items, empty }) {
  if (!items.length) return <p className="text-[13px] text-[#A3A3A3]">{empty}</p>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span
          key={item}
          className="px-2 py-0.5 rounded text-[12px] bg-[#F5F5F5] border border-[#E5E5E5] text-[#525252]"
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="mt-5">
      <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#777777] mb-2">{title}</h4>
      {children}
    </section>
  );
}

/** Category details. Loads the full category when opened; `onAuthError` handles a 401. */
export default function CategoryDetailsModal({ categoryId, onClose, onAuthError }) {
  const [state, setState] = useState({ status: "idle", data: null, error: "" });
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!categoryId) return;
    const id = ++requestId.current;
    setState({ status: "loading", data: null, error: "" });
    try {
      const data = await fetchCategory(categoryId);
      if (id === requestId.current) setState({ status: "ready", data, error: "" });
    } catch (error) {
      if (id !== requestId.current) return;
      if (onAuthError?.(error)) return;
      setState({ status: "error", data: null, error: error.message });
    }
  }, [categoryId, onAuthError]);

  useEffect(() => {
    load();
  }, [load]);

  const category = state.data;

  return (
    <Modal open={Boolean(categoryId)} onClose={onClose} title={null} maxWidth={560} labelledBy="category-details-title">
      <h3 id="category-details-title" className="sr-only">
        Category details
      </h3>

      {state.status === "loading" || state.status === "idle" ? (
        <div className="py-12 flex flex-col items-center gap-3 text-[#777777]" aria-busy="true">
          <span className="w-6 h-6 rounded-full border-2 border-[#E5E5E5] border-t-[#204654] animate-spin" />
          <span className="text-[13px]">Loading category…</span>
        </div>
      ) : null}

      {state.status === "error" ? (
        <div className="py-10 text-center">
          <p className="text-[14px] text-[#BA1A1A]">{state.error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#204654] hover:bg-[#183642] rounded-lg cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : null}

      {category ? (
        <>
          <div className="flex items-start gap-3 pr-8">
            <span className="w-11 h-11 rounded-xl bg-[#204654]/10 text-[#204654] flex items-center justify-center shrink-0">
              <MIcon name="folder" size={22} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[18px] font-bold text-[#171717] leading-snug">{category.name}</span>
                <CategoryStatusPill status={category.status} />
              </div>
              <span className="text-[12px] text-[#777777]">{category.code}</span>
            </div>
          </div>

          {category.description ? (
            <p className="text-[14px] text-[#525252] leading-relaxed mt-4">{category.description}</p>
          ) : null}

          <Section title={`Specialized Categories (${category.specializedCount ?? category.specialized?.length ?? 0})`}>
            <Chips items={(category.specialized || []).map((s) => s.name)} empty="No specialized categories." />
          </Section>

          <Section title="Alternative Search Terms">
            <Chips items={category.searchTerms || []} empty="No alternative search terms." />
          </Section>

          <Section title="Your Publication Usage">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E5E5E5] bg-[#FBF9F8] p-3.5">
                <div className="text-[12px] text-[#777777]">Your Published Posts</div>
                <div className="text-[20px] font-bold text-[#131313] mt-0.5">{category.myPublishedPosts ?? 0}</div>
              </div>
              <div className="rounded-xl border border-[#E5E5E5] bg-[#FBF9F8] p-3.5">
                <div className="text-[12px] text-[#777777]">Category Status</div>
                <div className="mt-1.5">
                  <CategoryStatusPill status={category.status} />
                </div>
              </div>
            </div>
          </Section>
        </>
      ) : null}

      <div className="flex justify-end mt-6">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-[#404040] bg-white border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] transition-colors cursor-pointer shadow-sm"
        >
          Close
        </button>
      </div>
    </Modal>
  );
}
