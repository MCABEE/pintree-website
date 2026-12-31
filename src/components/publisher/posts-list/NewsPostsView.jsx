"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { fetchActiveCategories, fetchNewsPosts, scheduleNewsPost, unscheduleNewsPost } from "@/utils/newsPublisher";

import { usePublisher } from "../PublisherContext";
import { formatWhen } from "../activity-log/activityText";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../posts/PostFormParts";
import ScheduleModal from "../posts/ScheduleModal";
import { mapServerFieldErrors, zonedParts } from "../posts/newsPostForm";
import FilterSelect from "../ui/FilterSelect";
import MIcon from "../ui/MIcon";
import Pagination from "../ui/Pagination";
import { useToast } from "../ui/Toast";
import useSearchBox from "../ui/useSearchBox";
import DeletePostDialog from "./DeletePostDialog";
import PostDetailsModal from "./PostDetailsModal";
import PostRow, { ROW_GRID } from "./PostRow";

const PAGE_SIZE = 10;
const COMPOSER = "/publisher/posts/new";
/** Tabs: value in the address, label, name in `counts`, status sent to the server, text when it is empty. */
const TABS = [
  ["all", "All", "all", "ALL", "No news posts yet"],
  ["published", "Published", "published", "PUBLISHED", "No published posts yet"],
  ["scheduled", "Scheduled", "scheduled", "SCHEDULED", "No scheduled posts"],
  ["drafts", "Drafts", "drafts", "DRAFT", "No drafts"],
  ["failed", "Failed", "failed", "FAILED", "No failed posts"],
].map(([value, label, count, status, empty]) => ({ value, label, count, status, empty }));
const FORMATS = [
  { value: "ARTICLE", label: "Article" },
  { value: "YOUTUBE", label: "YouTube" },
];
const NO_ERRORS = {};
const EMPTY_LIST = { status: "loading", items: [], pagination: null, error: "" };

function readParams(searchParams) {
  const page = Number.parseInt(searchParams.get("page") || "1", 10);
  const pick = (name, options, fallback) => (options.some((o) => o.value === searchParams.get(name)) ? searchParams.get(name) : fallback);
  return {
    tab: pick("status", TABS, "all"),
    q: (searchParams.get("q") || "").slice(0, 100),
    category: (searchParams.get("category") || "").slice(0, 64),
    format: pick("format", FORMATS, ""),
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

function SkeletonRows() {
  return Array.from({ length: 5 }, (_, i) => (
    <li key={i} className="flex items-center gap-3 p-4 animate-pulse">
      <span className="w-20 h-[52px] rounded-lg bg-[#F0F0F0] shrink-0" />
      <span className="flex-1 flex flex-col gap-2">
        <span className="h-3.5 w-2/3 rounded bg-[#EDEDED]" />
        <span className="h-2.5 w-1/3 rounded bg-[#F3F3F3]" />
      </span>
    </li>
  ));
}

/** News Posts. With `scheduledOnly` it is the Scheduled Posts page: posts waiting for their time, soonest first. */
export default function NewsPostsView({ scheduledOnly = false }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { me, reloadMe } = usePublisher();
  const { showToast } = useToast();
  const timeZone = me?.timeZone;
  const { tab, q, category, format, page } = readParams(searchParams);
  const activeTab = TABS.find((t) => t.value === tab);
  const status = scheduledOnly ? "SCHEDULED,FAILED" : activeTab.status;

  const [list, setList] = useState(EMPTY_LIST);
  const [counts, setCounts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [dialog, setDialog] = useState(null); // { type: "view" | "delete" | "schedule", post }
  const [schedule, setSchedule] = useState({ busy: false, errors: NO_ERRORS });
  const [movingId, setMovingId] = useState(null);
  const latest = useRef(0);
  const shownStatus = useRef(status);
  const sending = useRef(false); // blocks a double click before the busy state is rendered
  const written = useRef(null); // filters on their way to the address, so a quick second change keeps the first

  useEffect(() => {
    written.current = null;
  }, [searchParams]);

  /** Writes the filters to the address (replace, so Back leaves the page). */
  const updateParams = useCallback(
    (changes) => {
      const next = { ...(written.current || readParams(searchParams)), page: 1, ...changes };
      written.current = next;
      const qs = new URLSearchParams();
      if (next.tab !== "all" && !scheduledOnly) qs.set("status", next.tab);
      if (next.q) qs.set("q", next.q);
      if (next.category) qs.set("category", next.category);
      if (next.format) qs.set("format", next.format);
      if (next.page > 1) qs.set("page", String(next.page));
      const text = qs.toString();
      router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams, scheduledOnly],
  );
  const [searchText, setSearchText, clearSearchBox] = useSearchBox(
    q,
    useCallback((term) => updateParams({ q: term }), [updateParams]),
  );

  /** 401: back to login. MEMBER_REQUIRED: nobody is confirmed any more. /me shows which. */
  const checkSession = useCallback(
    (error) => {
      if (error.status === 401 || error.details?.some((d) => d.message === "MEMBER_REQUIRED")) reloadMe();
    },
    [reloadMe],
  );

  const load = useCallback(async () => {
    const id = ++latest.current;
    // Another tab starts empty; a new page, search or action keeps the rows until the answer is here.
    const sameTab = shownStatus.current === status;
    shownStatus.current = status;
    setList((current) => (sameTab && current.items.length ? { ...current, status: "refreshing", error: "" } : EMPTY_LIST));
    try {
      const data = await fetchNewsPosts({ status, search: q, categoryId: category, format, page, limit: PAGE_SIZE });
      if (id !== latest.current) return;
      // The page emptied (e.g. its last post was deleted): step back.
      if (page > data.pagination.totalPages) {
        updateParams({ page: data.pagination.totalPages });
        return;
      }
      setList({ status: "ready", items: data.items, pagination: data.pagination, error: "" });
      setCounts(data.counts);
    } catch (error) {
      if (id !== latest.current) return;
      checkSession(error);
      setList({ ...EMPTY_LIST, status: "error", error: error.message });
    }
  }, [status, q, category, format, page, updateParams, checkSession]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    let open = true;
    // Without the categories only this filter is short; the list itself still works.
    fetchActiveCategories()
      .then((items) => open && setCategories(Array.isArray(items) ? items : []))
      .catch(() => {});
    return () => {
      open = false;
    };
  }, []);

  const categoryOptions = useMemo(() => {
    const options = categories.map(({ id, name }) => ({ value: id, label: name }));
    // A category from the address that is switched off, or not loaded yet.
    if (category && !options.some((o) => o.value === category)) options.unshift({ value: category, label: "Selected category" });
    return options;
  }, [categories, category]);

  const closeDialog = () => setDialog(null);

  /** Someone else, or the scheduler, changed or deleted the post meanwhile. Returns true when handled. */
  const handleStale = useCallback(
    (error) => {
      if (error.status !== 404 && error.status !== 409) return false;
      setDialog(null);
      showToast(error.status === 404 ? "This post was already deleted." : error.apiMessage, "error");
      load();
      return true;
    },
    [load, showToast],
  );
  const handleViewError = useCallback(
    (error) => {
      checkSession(error);
      return handleStale(error);
    },
    [checkSession, handleStale],
  );

  const moveToDrafts = async (post) => {
    if (sending.current) return;
    sending.current = true;
    setMovingId(post.id);
    try {
      await unscheduleNewsPost(post.id);
      showToast("News post moved to drafts.");
      load();
    } catch (error) {
      checkSession(error);
      if (!handleStale(error)) showToast(error.message, "error");
    } finally {
      sending.current = false;
      setMovingId(null);
    }
  };

  const confirmSchedule = async ({ date, time }) => {
    if (sending.current) return;
    sending.current = true;
    setSchedule({ busy: true, errors: NO_ERRORS });
    try {
      const result = await scheduleNewsPost(dialog.post.id, { date, time });
      setSchedule({ busy: false, errors: NO_ERRORS });
      closeDialog();
      showToast("News post rescheduled.", "success", `It goes out on ${formatWhen(result.scheduledAt, timeZone)}.`);
      load();
    } catch (error) {
      checkSession(error);
      const { date: dateError, time: timeError, ...other } = mapServerFieldErrors(error.details);
      const stale = handleStale(error);
      let errors = { form: error.message };
      if (stale) errors = NO_ERRORS;
      else if (dateError || timeError) errors = { date: dateError, time: timeError };
      else if (error.status === 422 && Object.keys(other).length) {
        errors = { form: `This post isn’t ready to publish: ${Object.values(other).join("; ")}. Choose Edit to fix it.` };
      }
      setSchedule({ busy: false, errors });
    } finally {
      sending.current = false;
    }
  };

  const openSchedule = (post) => {
    setSchedule({ busy: false, errors: NO_ERRORS });
    setDialog({ type: "schedule", post });
  };
  const scheduledPost = dialog?.type === "schedule" ? dialog.post : null;
  const scheduleInitial = useMemo(() => {
    const isFuture = scheduledPost?.scheduledAt && new Date(scheduledPost.scheduledAt) > new Date();
    return isFuture ? zonedParts(new Date(scheduledPost.scheduledAt), timeZone) : null;
  }, [scheduledPost, timeZone]);

  const filtered = Boolean(q || category || format);
  const clearFilters = () => {
    clearSearchBox();
    updateParams({ q: "", category: "", format: "" });
  };
  const loaded = list.status === "ready" || list.status === "refreshing";
  const empty = scheduledOnly ? "No scheduled posts" : activeTab.empty;

  return (
    <div className="flex flex-col w-full gap-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] sm:text-[30px] font-bold text-[#131313] tracking-tight leading-tight">
            {scheduledOnly ? "Scheduled Posts" : "News Posts"}
          </h1>
          <p className="text-[14px] text-[#525252] leading-normal max-w-xl">
            {scheduledOnly
              ? "Posts waiting for their time, soonest first, and posts that could not be published."
              : "Every news post of your publication: drafts, scheduled and published."}
          </p>
        </div>
        <Link href={COMPOSER} className={`${primaryButtonClass} shrink-0`}>
          <MIcon name="add" />
          Create News Post
        </Link>
      </div>

      <section aria-label="Posts" className="w-full rounded-2xl bg-white border border-[#E5E5E5] p-4 sm:p-6 flex flex-col gap-5 shadow-sm">
        {scheduledOnly ? null : (
          <div role="tablist" aria-label="Filter by status" className="flex flex-wrap items-center p-1 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5] w-fit max-w-full">
            {TABS.filter((t) => t.value !== "failed" || counts?.failed || tab === "failed").map((t) => {
              const selected = t.value === tab;
              return (
                <button
                  key={t.value}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => !selected && updateParams({ tab: t.value })}
                  className={`px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer ${
                    selected ? "font-semibold bg-white text-[#131313] shadow-sm" : "font-medium text-[#525252] hover:text-[#131313]"
                  }`}
                >
                  {t.label}
                  {counts ? ` (${counts[t.count]})` : ""}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex flex-col gap-1.5 flex-[2]">
            <label htmlFor="posts-search" className="text-[12px] font-medium text-[#525252]">
              Search
            </label>
            <div className="relative">
              <MIcon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-[#777777]" />
              <input
                id="posts-search"
                type="search"
                value={searchText}
                maxLength={100}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search by headline..."
                className={`${inputClass(false)} h-10 pl-9 pr-3`}
              />
            </div>
          </div>
          <FilterSelect
            id="posts-category"
            label="Category"
            allLabel="All categories"
            value={category}
            onChange={(value) => updateParams({ category: value })}
            options={categoryOptions}
          />
          <FilterSelect
            id="posts-format"
            label="Format"
            allLabel="All formats"
            value={format}
            onChange={(value) => updateParams({ format: value })}
            options={FORMATS}
          />
        </div>

        <div className="w-full border border-[#E5E5E5] rounded-xl overflow-hidden" aria-busy={list.status !== "ready"}>
          <div
            aria-hidden="true"
            className={`hidden bg-[#FBF9F8] border-b border-[#E5E5E5] text-[12px] font-semibold text-[#777777] uppercase tracking-wider py-3 px-4 ${ROW_GRID}`}
          >
            <span>Post</span>
            <span>Status</span>
            <span>Date</span>
            <span>By</span>
            <span className="text-right">Views</span>
            <span className="text-right">Actions</span>
          </div>

          {list.status === "loading" ? (
            <ul aria-label="Loading posts" className="divide-y divide-[#E5E5E5]">
              <SkeletonRows />
            </ul>
          ) : null}

          {list.status === "error" ? (
            <div className="py-12 px-4 text-center">
              <p role="alert" className="text-[14px] text-[#BA1A1A]">
                {list.error}
              </p>
              <button type="button" onClick={load} className={`${primaryButtonClass} mt-4`}>
                Try again
              </button>
            </div>
          ) : null}

          {loaded && !list.items.length ? (
            <div className="py-12 px-4 flex flex-col items-center text-center">
              <span className="w-10 h-10 rounded-full bg-[#F5F5F5] text-[#777777] flex items-center justify-center mb-3">
                <MIcon name={filtered ? "search_off" : "newspaper"} size={20} />
              </span>
              <p className="text-[14px] font-medium text-[#131313]">{filtered ? "No posts match these filters" : empty}</p>
              {filtered ? (
                <button type="button" onClick={clearFilters} className={`${secondaryButtonClass} mt-4`}>
                  Clear filters
                </button>
              ) : null}
            </div>
          ) : null}

          {loaded && list.items.length ? (
            <ul className={`divide-y divide-[#E5E5E5] transition-opacity ${list.status === "refreshing" ? "opacity-60" : ""}`}>
              {list.items.map((post) => (
                <PostRow
                  key={post.id}
                  post={post}
                  timeZone={timeZone}
                  moving={movingId === post.id}
                  onView={() => setDialog({ type: "view", post })}
                  onReschedule={() => openSchedule(post)}
                  onMoveToDrafts={() => moveToDrafts(post)}
                  onDelete={() => setDialog({ type: "delete", post })}
                />
              ))}
            </ul>
          ) : null}
        </div>

        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={list.pagination?.total ?? 0}
          totalPages={list.pagination?.totalPages ?? 1}
          noun={["post", "posts"]}
          onChange={(next) => updateParams({ page: next })}
        />
      </section>

      {dialog?.type === "view" ? (
        <PostDetailsModal post={dialog.post} me={me} onClose={closeDialog} onError={handleViewError} />
      ) : null}
      {dialog?.type === "delete" ? (
        <DeletePostDialog
          post={dialog.post}
          onClose={closeDialog}
          onDone={() => {
            closeDialog();
            showToast("News post deleted.");
            load();
          }}
          onFailed={(error) => {
            checkSession(error);
            return handleStale(error);
          }}
        />
      ) : null}
      <ScheduleModal
        open={Boolean(scheduledPost)}
        onClose={closeDialog}
        onConfirm={confirmSchedule}
        busy={schedule.busy}
        errors={schedule.errors}
        timeZone={timeZone}
        timeZoneLabel={me?.timeZoneLabel}
        timeZoneName={me?.timeZoneName}
        initial={scheduleInitial}
      />
    </div>
  );
}
