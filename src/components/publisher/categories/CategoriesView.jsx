"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { clearAuthSession } from "@/utils/auth";
import { fetchCategories, fetchCategorySummary, setCategoryActive } from "@/utils/newsPublisher";

import MIcon from "../ui/MIcon";
import { useToast } from "../ui/Toast";
import CategoryDetailsModal from "./CategoryDetailsModal";
import CategoryStatusDialog from "./CategoryStatusDialog";
import CategoryStatusPill from "./CategoryStatusPill";

const PAGE_SIZE = 10;
const STATUSES = ["all", "active", "inactive"];
const SORTS = [
  { value: "name_asc", label: "Alphabetical (A–Z)" },
  { value: "name_desc", label: "Alphabetical (Z–A)" },
];
const SEARCH_DEBOUNCE_MS = 300;
const GRID_COLUMNS = "6% 20% 36% 12% 26%";

function readParams(searchParams) {
  const status = searchParams.get("status");
  const sort = searchParams.get("sort");
  const page = Number.parseInt(searchParams.get("page") || "1", 10);
  return {
    q: (searchParams.get("q") || "").slice(0, 100),
    status: STATUSES.includes(status) ? status : "all",
    sort: SORTS.some((s) => s.value === sort) ? sort : "name_asc",
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

const pad2 = (n) => String(n).padStart(2, "0");

/** Page numbers around the current page: [1, "…", 4, 5, 6, "…", 12]. */
function pageWindow(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push(`gap-${page}`);
    result.push(page);
  });
  return result;
}

function StatCard({ label, value, hint, icon, iconTone, hintTone = "text-[#777777] font-normal", loading }) {
  return (
    <div className="bg-white border border-[#E5E5E5] rounded-xl p-5 flex flex-col justify-between shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-medium text-[#777777]">{label}</span>
        <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconTone}`}>
          <MIcon name={icon} />
        </span>
      </div>
      <div className="flex flex-col gap-0.5 mt-2">
        {loading ? (
          <span className="h-7 w-14 rounded bg-[#F0F0F0] animate-pulse" />
        ) : (
          <span className="text-[28px] font-bold text-[#131313] tracking-tight leading-none">{value ?? "—"}</span>
        )}
        <span className={`text-[12px] ${hintTone}`}>{hint}</span>
      </div>
    </div>
  );
}

function SkeletonRows() {
  return Array.from({ length: 6 }, (_, i) => (
    <div key={i} className="grid items-center py-4 px-4 animate-pulse" style={{ gridTemplateColumns: GRID_COLUMNS }}>
      <div className="mx-auto h-3 w-5 rounded bg-[#F0F0F0]" />
      <div className="flex flex-col gap-1.5 pr-2">
        <div className="h-3.5 w-3/4 rounded bg-[#EDEDED]" />
        <div className="h-2.5 w-14 rounded bg-[#F3F3F3]" />
      </div>
      <div className="flex flex-col gap-1.5 pr-3">
        <div className="h-4 w-2/3 rounded bg-[#F3F3F3]" />
        <div className="h-4 w-1/2 rounded bg-[#F3F3F3]" />
      </div>
      <div className="mx-auto h-5 w-16 rounded-full bg-[#F0F0F0]" />
      <div className="flex justify-end gap-2 pr-2">
        <div className="h-8 w-24 rounded-lg bg-[#F3F3F3]" />
        <div className="h-8 w-20 rounded-lg bg-[#F3F3F3]" />
      </div>
    </div>
  ));
}

export default function CategoriesView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const params = readParams(searchParams);

  const [searchInput, setSearchInput] = useState(params.q);
  const [summary, setSummary] = useState({ status: "loading", data: null });
  const [list, setList] = useState({ status: "loading", items: [], pagination: null, error: "" });
  const [detailsId, setDetailsId] = useState(null);
  const [pending, setPending] = useState(null); // { category, action }
  const [actionState, setActionState] = useState({ busy: false, error: "" });
  const listRequest = useRef(0);
  const summaryRequest = useRef(0);
  const pushedQuery = useRef(params.q); // last search term this page wrote to the URL

  /** Writes the table state to the URL (replace, so the back button leaves the page). */
  const updateParams = useCallback(
    (changes) => {
      const next = { ...readParams(searchParams), ...changes };
      const qs = new URLSearchParams();
      if (next.q) qs.set("q", next.q);
      if (next.status !== "all") qs.set("status", next.status);
      if (next.sort !== "name_asc") qs.set("sort", next.sort);
      if (next.page > 1) qs.set("page", String(next.page));
      const text = qs.toString();
      router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  /** A 401 ends the session: back to login. Returns true when handled. */
  const handleAuthError = useCallback(
    (error) => {
      if (error?.status !== 401) return false;
      clearAuthSession();
      router.replace(`/login?redirect=${encodeURIComponent("/publisher/categories")}`);
      return true;
    },
    [router],
  );

  const loadSummary = useCallback(async () => {
    const id = ++summaryRequest.current;
    try {
      const data = await fetchCategorySummary();
      if (id === summaryRequest.current) setSummary({ status: "ready", data });
    } catch (error) {
      if (id !== summaryRequest.current || handleAuthError(error)) return;
      setSummary((current) => ({ status: current.data ? "ready" : "error", data: current.data }));
    }
  }, [handleAuthError]);

  const { q, status, sort, page } = params;

  const loadList = useCallback(async () => {
    const id = ++listRequest.current;
    setList((current) => ({ ...current, status: current.items.length ? "refreshing" : "loading", error: "" }));
    try {
      const data = await fetchCategories({ search: q, status, sort, page, limit: PAGE_SIZE });
      if (id !== listRequest.current) return;
      const totalPages = data?.pagination?.totalPages || 1;
      // The page emptied (e.g. the last row moved to the other tab): step back.
      if (page > totalPages) {
        updateParams({ page: totalPages });
        return;
      }
      setList({ status: "ready", items: data?.items || [], pagination: data?.pagination || null, error: "" });
    } catch (error) {
      if (id !== listRequest.current || handleAuthError(error)) return;
      setList((current) => ({ ...current, status: "error", error: error.message }));
    }
  }, [q, status, sort, page, updateParams, handleAuthError]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  // Debounced search → URL (page resets to 1).
  useEffect(() => {
    const term = searchInput.trim();
    if (term === q) return undefined;
    const timer = setTimeout(() => {
      pushedQuery.current = term;
      updateParams({ q: term, page: 1 });
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput, q, updateParams]);

  // Keep the box in step when the URL changes from outside (back/forward). Our own debounced
  // writes are skipped, or text typed while the URL was updating would be overwritten.
  useEffect(() => {
    if (q === pushedQuery.current) return;
    pushedQuery.current = q;
    setSearchInput(q);
  }, [q]);

  const openStatusDialog = (category) => {
    setActionState({ busy: false, error: "" });
    setPending({ category, action: category.status === "ACTIVE" ? "deactivate" : "activate" });
  };

  const closeStatusDialog = () => {
    if (!actionState.busy) setPending(null);
  };

  const confirmStatusChange = async () => {
    if (!pending || actionState.busy) return;
    const { category, action } = pending;
    const activate = action === "activate";
    setActionState({ busy: true, error: "" });
    try {
      const updated = await setCategoryActive(category.id, activate);
      setPending(null);
      setActionState({ busy: false, error: "" });
      showToast(activate ? "Category activated successfully." : "Category deactivated successfully.");
      setList((current) => ({
        ...current,
        items: current.items.map((item) =>
          item.id === category.id ? { ...item, status: updated?.status || (activate ? "ACTIVE" : "INACTIVE") } : item,
        ),
      }));
      loadSummary();
      // Under the Active or Inactive tab the row now belongs to the other tab.
      if (status !== "all") loadList();
    } catch (error) {
      if (handleAuthError(error)) return;
      if (error.status === 404) {
        setPending(null);
        setActionState({ busy: false, error: "" });
        showToast("This category is no longer available.", "error");
        loadSummary();
        loadList();
        return;
      }
      setActionState({ busy: false, error: error.message });
    }
  };

  const counts = summary.data;
  const pagination = list.pagination;
  const totalPages = pagination?.totalPages || 1;
  const total = pagination?.total ?? 0;
  const firstRow = total ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastRow = Math.min(page * PAGE_SIZE, total);
  const tabs = [
    { value: "all", label: "All Categories", count: counts?.total },
    { value: "active", label: "Active", count: counts?.active },
    { value: "inactive", label: "Inactive", count: counts?.inactive },
  ];
  const summaryLoading = summary.status === "loading";

  return (
    <div className="flex flex-col w-full gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] sm:text-[30px] font-bold text-[#131313] tracking-tight leading-tight">
            News Categories
          </h1>
          <p className="text-[14px] text-[#525252] leading-normal">
            Manage the news categories available for your publication. Activate the categories relevant to your
            editorial coverage.
          </p>
        </div>
        <div className="inline-flex items-start sm:items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5] text-[13px] text-[#525252] w-fit mt-1">
          <MIcon name="info" className="text-[#204654] shrink-0" />
          <span>Pintree maintains the master category library to ensure consistent news classification across publications.</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
        <StatCard
          label="Total Categories"
          value={counts?.total}
          hint="Pintree master category library"
          icon="category"
          iconTone="bg-[#F5F5F5] text-[#204654]"
          loading={summaryLoading}
        />
        <StatCard
          label="Specialized Categories"
          value={counts?.specializedTotal}
          hint="Across all main categories"
          hintTone="text-[#204654] font-medium"
          icon="account_tree"
          iconTone="bg-[#204654]/10 text-[#204654]"
          loading={summaryLoading}
        />
        <StatCard
          label="Active Categories"
          value={counts?.active}
          hint="Enabled for this publication"
          hintTone="text-[#2E7D32] font-medium"
          icon="check_circle"
          iconTone="bg-[#E8F5E9] text-[#2E7D32]"
          loading={summaryLoading}
        />
        <StatCard
          label="Inactive Categories"
          value={counts?.inactive}
          hint="Not currently available for publishing"
          icon="visibility_off"
          iconTone="bg-[#F5F5F5] text-[#757575]"
          loading={summaryLoading}
        />
      </div>

      <section className="w-full rounded-2xl bg-white border border-[#E5E5E5] p-4 sm:p-6 flex flex-col gap-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5E5E5] pb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-[20px] font-bold text-[#202020] tracking-tight">Category Library</h2>
            {counts ? (
              <span className="px-2.5 py-0.5 rounded-full bg-[#F5F5F5] border border-[#E5E5E5] text-[12px] text-[#525252] font-medium">
                {counts.total} Master {counts.total === 1 ? "Category" : "Categories"}
              </span>
            ) : null}
          </div>
          <div className="text-[13px] text-[#777777] hidden sm:block">
            Select categories to activate them in your publication composer
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <MIcon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[#777777]" />
            <input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              maxLength={100}
              aria-label="Search categories or keywords"
              placeholder="Search categories or keywords..."
              className="w-full h-10 pl-9 pr-4 text-[13px] rounded-lg border border-[#E5E5E5] bg-[#FBF9F8] focus:bg-white focus:outline-none focus:border-[#204654] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div role="tablist" aria-label="Filter by status" className="inline-flex items-center p-1 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5]">
              {tabs.map((tab) => {
                const selected = status === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => !selected && updateParams({ status: tab.value, page: 1 })}
                    className={`px-3 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                      selected ? "font-semibold bg-white text-[#131313] shadow-sm" : "font-medium text-[#525252] hover:text-[#131313]"
                    }`}
                  >
                    {tab.label}
                    {tab.count !== undefined ? ` (${tab.count})` : ""}
                  </button>
                );
              })}
            </div>

            <label className="flex items-center gap-2">
              <span className="text-xs text-[#777777] font-medium hidden sm:inline">Sort:</span>
              <span className="relative flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#131313] bg-white border border-[#E5E5E5] rounded-lg shadow-sm hover:border-neutral-400 focus-within:border-[#204654]">
                <MIcon name="sort_by_alpha" size={16} className="text-[#777777]" />
                <span>{SORTS.find((s) => s.value === sort)?.label}</span>
                <MIcon name="expand_more" size={16} className="text-[#777777]" />
                <select
                  aria-label="Sort categories"
                  value={sort}
                  onChange={(event) => updateParams({ sort: event.target.value, page: 1 })}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                >
                  {SORTS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </span>
            </label>
          </div>
        </div>

        <div className="w-full border border-[#E5E5E5] rounded-xl overflow-x-auto">
          <div className="min-w-[860px] text-left text-[13px]" aria-busy={list.status !== "ready"}>
            <div
              className="grid items-center bg-[#FBF9F8] border-b border-[#E5E5E5] text-[12px] font-semibold text-[#777777] uppercase tracking-wider py-3.5 px-4"
              style={{ gridTemplateColumns: GRID_COLUMNS }}
            >
              <div className="text-center whitespace-nowrap">No.</div>
              <div>Category Name</div>
              <div>Specialized Categories</div>
              <div className="text-center">Status</div>
              <div className="text-right pr-2">Actions</div>
            </div>

            {list.status === "loading" ? (
              <div className="divide-y divide-[#E5E5E5]">
                <SkeletonRows />
              </div>
            ) : null}

            {list.status === "error" ? (
              <div className="py-12 px-4 text-center">
                <p className="text-[14px] text-[#BA1A1A]">{list.error}</p>
                <button
                  type="button"
                  onClick={loadList}
                  className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#204654] hover:bg-[#183642] rounded-lg cursor-pointer"
                >
                  Try again
                </button>
              </div>
            ) : null}

            {(list.status === "ready" || list.status === "refreshing") && list.items.length === 0 ? (
              <div className="py-12 px-4 text-center">
                <div className="mx-auto w-10 h-10 rounded-full bg-[#F5F5F5] text-[#777777] flex items-center justify-center mb-3">
                  <MIcon name={q ? "search_off" : "folder_off"} size={20} />
                </div>
                <p className="text-[14px] font-medium text-[#131313]">
                  {q
                    ? `No categories match "${q}"`
                    : status === "active"
                      ? "No active categories yet"
                      : status === "inactive"
                        ? "All categories are active"
                        : "No categories yet"}
                </p>
                <p className="text-[13px] text-[#777777] mt-1">
                  {q
                    ? "Try a different name, code or keyword."
                    : status === "active"
                      ? "Activate categories to use them in your news posts."
                      : status === "inactive"
                        ? "Every category in the library is enabled for your publication."
                        : "Pintree hasn't published its category library yet."}
                </p>
                {q ? (
                  <button
                    type="button"
                    onClick={() => {
                      pushedQuery.current = "";
                      setSearchInput("");
                      updateParams({ q: "", page: 1 });
                    }}
                    className="mt-4 px-4 py-2 text-sm font-medium text-[#404040] bg-white border border-[#D4D4D4] rounded-lg hover:bg-[#F5F5F5] cursor-pointer"
                  >
                    Clear search
                  </button>
                ) : null}
              </div>
            ) : null}

            {(list.status === "ready" || list.status === "refreshing") && list.items.length > 0 ? (
              <div
                className={`divide-y divide-[#E5E5E5] transition-opacity ${list.status === "refreshing" ? "opacity-60" : ""}`}
              >
                {list.items.map((category, index) => {
                  const active = category.status === "ACTIVE";
                  const more = Math.max((category.specializedCount || 0) - (category.specialized?.length || 0), 0);
                  return (
                    <div
                      key={category.id}
                              className="grid items-center py-4 px-4 hover:bg-[#FBF9F8] transition-colors"
                      style={{ gridTemplateColumns: GRID_COLUMNS }}
                    >
                      <div className="text-center font-medium text-[#777777]">
                        {pad2((page - 1) * PAGE_SIZE + index + 1)}
                      </div>
                      <div className="flex flex-col pr-2 min-w-0">
                        <span className="font-bold text-[#131313] text-[14px] leading-snug break-words">
                          {category.name}
                        </span>
                        <span className="text-[11px] text-[#777777] mt-0.5">{category.code}</span>
                      </div>
                      <div className="flex flex-col items-start gap-1 pr-3 min-w-0">
                        {category.specialized?.length ? (
                          category.specialized.map((item) => (
                            <span
                              key={item.id}
                              title={item.name}
                              className="px-2 py-0.5 rounded text-[11px] bg-[#F5F5F5] border border-[#E5E5E5] text-[#525252] truncate max-w-full"
                            >
                              {item.name}
                            </span>
                          ))
                        ) : (
                          <span className="text-[12px] text-[#A3A3A3]">—</span>
                        )}
                        {more > 0 ? (
                          <button
                            type="button"
                            onClick={() => setDetailsId(category.id)}
                            className="text-[11px] text-[#777777] font-medium hover:text-[#204654] cursor-pointer pt-0.5"
                          >
                            +{more} more
                          </button>
                        ) : null}
                      </div>
                      <div className="flex items-center justify-center">
                        <CategoryStatusPill status={category.status} />
                      </div>
                      <div className="flex items-center justify-end gap-2 pr-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDetailsId(category.id)}
                          className="h-8 px-2.5 text-xs font-medium rounded-lg bg-white border border-[#E5E5E5] text-[#202020] hover:bg-neutral-50 transition-colors shadow-sm inline-flex items-center justify-center cursor-pointer"
                        >
                          View Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openStatusDialog(category)}
                          aria-label={`${active ? "Deactivate" : "Activate"} ${category.name}`}
                          className={`h-8 px-2.5 min-w-[90px] text-xs font-medium rounded-lg transition-colors inline-flex items-center justify-center cursor-pointer ${
                            active
                              ? "text-[#BA1A1A] bg-white border border-[#BA1A1A]/30 hover:bg-[#BA1A1A]/5"
                              : "text-white bg-[#204654] hover:bg-[#183642] border border-[#204654] shadow-sm"
                          }`}
                        >
                          {active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>

        {total > 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <span className="text-[13px] text-[#777777]">
              Showing{" "}
              <span className="font-medium text-[#131313]">
                {firstRow}–{lastRow}
              </span>{" "}
              of <span className="font-medium text-[#131313]">{total}</span>{" "}
              {total === 1 ? "category" : "categories"}
            </span>
            {totalPages > 1 ? (
              <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateParams({ page: page - 1 })}
                  className="px-3 py-1.5 rounded-lg border border-[#E5E5E5] text-xs font-medium text-[#131313] hover:bg-[#F5F5F5] transition-colors cursor-pointer disabled:text-[#A3A3A3] disabled:bg-[#F5F5F5] disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                {pageWindow(page, totalPages).map((item) =>
                  typeof item === "string" ? (
                    <span key={item} className="px-1.5 text-xs text-[#A3A3A3]">
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      aria-current={item === page ? "page" : undefined}
                      onClick={() => item !== page && updateParams({ page: item })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        item === page
                          ? "bg-[#204654] text-white shadow-sm"
                          : "border border-[#E5E5E5] text-[#525252] hover:bg-[#F5F5F5]"
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => updateParams({ page: page + 1 })}
                  className="px-3 py-1.5 rounded-lg border border-[#E5E5E5] text-xs font-medium text-[#131313] hover:bg-[#F5F5F5] transition-colors cursor-pointer disabled:text-[#A3A3A3] disabled:bg-[#F5F5F5] disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            ) : null}
          </div>
        ) : null}
      </section>

      <CategoryStatusDialog
        category={pending?.category}
        action={pending?.action}
        busy={actionState.busy}
        error={actionState.error}
        onConfirm={confirmStatusChange}
        onClose={closeStatusDialog}
      />
      <CategoryDetailsModal categoryId={detailsId} onClose={() => setDetailsId(null)} onAuthError={handleAuthError} />
    </div>
  );
}
