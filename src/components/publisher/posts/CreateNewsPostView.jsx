"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { clearAuthSession } from "@/utils/auth";
import {
  createNewsPost,
  fetchActiveCategories,
  fetchNewsPost,
  previewYoutubeVideo,
  publishNewsPost,
  scheduleNewsPost,
  unscheduleNewsPost,
  updateNewsPost,
} from "@/utils/newsPublisher";

import { usePublisher } from "../PublisherContext";
import MIcon from "../ui/MIcon";
import { useToast } from "../ui/Toast";
import CreateSeriesModal from "./CreateSeriesModal";
import FeaturedImageField from "./FeaturedImageField";
import FeedPreview from "./FeedPreview";
import FindSeriesModal from "./FindSeriesModal";
import {
  CharCounter,
  ChoiceCard,
  FieldError,
  FieldLabel,
  KeywordInput,
  SectionCard,
  inputClass,
  keywordsRemainingLabel,
  primaryButtonClass,
  secondaryButtonClass,
} from "./PostFormParts";
import RichTextEditor from "./RichTextEditor";
import ScheduleModal from "./ScheduleModal";
import ScheduledSuccessModal from "./ScheduledSuccessModal";
import SeriesPanel from "./SeriesPanel";
import {
  FIELD_ORDER,
  HEADLINE_MAX,
  IMAGE_ALT_MAX,
  IMAGE_CAPTION_MAX,
  SUMMARY_MAX,
  emptyNewsPostForm,
  findPublishIssues,
  formatDateLabel,
  formatTime12,
  headlineFromTitle,
  mapServerFieldErrors,
  newsPostDetailToForm,
  toNewsPostPayload,
  zoneAbbreviation,
  zonedParts,
} from "./newsPostForm";

const PAGE_PATH = "/publisher/posts/new";
const SCHEDULE_FIELDS = ["date", "time"];
/** Fields whose input sits inside a wrapper with a different id. */
const SCROLL_TARGET = { featuredImageId: "featured-media-section", format: "post-format", arrangement: "post-arrangement" };

/** { headline: "Enter a headline", … } → "Enter a headline. Choose a news category." in page order, at most three. */
function listProblems(fieldErrors) {
  const messages = FIELD_ORDER.filter((field) => fieldErrors[field]).map((field) => fieldErrors[field].replace(/\.$/, ""));
  const more = messages.length - 3;
  return `${messages.slice(0, 3).join(". ")}${more > 0 ? `, and ${more} more` : ""}.`;
}

const payloadKey = (form) => JSON.stringify(toNewsPostPayload(form));

function describedBy(errors, field) {
  return errors[field] ? `${field}-error` : undefined;
}

function PageSkeleton() {
  return (
    <div className="flex flex-col lg:flex-row gap-6 animate-pulse" aria-busy="true" aria-label="Loading the composer">
      <div className="w-full lg:w-[56%] flex flex-col gap-6">
        {[140, 120, 320, 200].map((h) => (
          <div key={h} className="rounded-xl bg-[#F5F5F5]" style={{ height: h }} />
        ))}
      </div>
      <div className="w-full lg:w-[44%] h-[520px] rounded-xl bg-[#F5F5F5]" />
    </div>
  );
}

function Notice({ icon, tone = "info", title, children, actions }) {
  const tones = {
    info: "border-[#204654]/20 bg-[#204654]/[0.04] text-[#204654]",
    warning: "border-[#F59E0B]/30 bg-[#FFFBEB] text-[#B45309]",
    error: "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]",
  };
  return (
    <div className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center gap-3 ${tones[tone]}`}>
      <MIcon name={icon} size={22} className="shrink-0" />
      <div className="flex-1 flex flex-col gap-0.5">
        <span className="text-[14px] font-semibold">{title}</span>
        {children ? <span className="text-[13px] text-[#525252]">{children}</span> : null}
      </div>
      {actions ? <div className="flex items-center gap-2 shrink-0">{actions}</div> : null}
    </div>
  );
}

/**
 * Create News Post (/publisher/posts/new, or ?draft=<id> to reopen a draft): compose, save a draft,
 * publish now or schedule. The server checks everything again on publish and schedule.
 */
export default function CreateNewsPostView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const draftParam = searchParams.get("draft");
  const { me } = usePublisher();
  const { showToast } = useToast();

  const [categories, setCategories] = useState({ status: "loading", items: [], error: "" });
  const [form, setForm] = useState(emptyNewsPostForm);
  const [post, setPost] = useState({ id: null, status: null, scheduledAt: null, failureReason: null });
  const [loadState, setLoadState] = useState(draftParam ? "loading" : "ready");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null); // 'draft' | 'publish' | 'schedule' | 'unschedule'
  const [editorKey, setEditorKey] = useState(0);
  const [youtubeCheck, setYoutubeCheck] = useState({ status: "idle", message: "" });
  const [findOpen, setFindOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleErrors, setScheduleErrors] = useState({});
  const [scheduleResult, setScheduleResult] = useState(null);

  const postIdRef = useRef(null);
  const savedKey = useRef(payloadKey(emptyNewsPostForm()));
  const loadRequest = useRef(0);
  /** Posts published or scheduled from this page: the URL may still name one for a moment after the reset. */
  const finishedIds = useRef(new Set());

  const timeZone = me?.timeZone || "Asia/Kolkata";
  const dirty = payloadKey(form) !== savedKey.current;

  /** A 401 ends the session: back to login. Returns true when handled. */
  const handleAuthError = useCallback(
    (error) => {
      if (error?.status !== 401) return false;
      clearAuthSession();
      const back = postIdRef.current ? `${PAGE_PATH}?draft=${postIdRef.current}` : PAGE_PATH;
      router.replace(`/login?redirect=${encodeURIComponent(back)}`);
      return true;
    },
    [router],
  );

  /* ---------- Loading ---------- */

  const loadCategories = useCallback(async () => {
    setCategories((c) => ({ ...c, status: "loading", error: "" }));
    try {
      const items = await fetchActiveCategories({ includeSpecialized: true });
      setCategories({ status: "ready", items: Array.isArray(items) ? items : [], error: "" });
    } catch (error) {
      if (handleAuthError(error)) return;
      setCategories({ status: "error", items: [], error: error.message });
    }
  }, [handleAuthError]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const applyDetail = useCallback((detail) => {
    const next = newsPostDetailToForm(detail);
    postIdRef.current = detail.id;
    setPost({
      id: detail.id,
      status: detail.status,
      scheduledAt: detail.scheduledAt || null,
      failureReason: detail.failureReason || null,
    });
    setForm(next);
    savedKey.current = payloadKey(next);
    setErrors({});
    setYoutubeCheck(next.youtube ? { status: "ok", message: next.youtube.title || "" } : { status: "idle", message: "" });
    setEditorKey((k) => k + 1);
  }, []);

  const startNew = useCallback(({ finished = false } = {}) => {
    if (finished && postIdRef.current) finishedIds.current.add(postIdRef.current);
    const empty = emptyNewsPostForm();
    postIdRef.current = null;
    setPost({ id: null, status: null, scheduledAt: null, failureReason: null });
    setForm(empty);
    savedKey.current = payloadKey(empty);
    setErrors({});
    setYoutubeCheck({ status: "idle", message: "" });
    setEditorKey((k) => k + 1);
    setLoadState("ready");
  }, []);

  const loadDraft = useCallback(
    async (id) => {
      const requestId = ++loadRequest.current;
      setLoadState("loading");
      try {
        const detail = await fetchNewsPost(id);
        if (requestId !== loadRequest.current) return;
        applyDetail(detail);
        setLoadState(detail.status === "PUBLISHED" || detail.status === "PUBLISHING" ? "published" : "ready");
      } catch (error) {
        if (requestId !== loadRequest.current || handleAuthError(error)) return;
        setLoadState(error.status === 404 ? "notfound" : "error");
      }
    },
    [applyDetail, handleAuthError],
  );

  // The URL decides which post is open. Our own replace after the first save already matches.
  useEffect(() => {
    if (draftParam && finishedIds.current.has(draftParam)) return;
    if (draftParam && draftParam !== postIdRef.current) loadDraft(draftParam);
    else if (!draftParam && postIdRef.current) startNew();
  }, [draftParam, loadDraft, startNew]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  /* ---------- Field changes ---------- */

  const clearError = (field) =>
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    clearError(field);
  };

  const activeCategory = useMemo(
    () => categories.items.find((c) => c.id === form.categoryId) || null,
    [categories.items, form.categoryId],
  );
  const specializedOptions = activeCategory?.specialized || [];
  const specializedName = specializedOptions.find((s) => s.id === form.specializedCategoryId)?.name || "";

  const changeCategory = (categoryId) => {
    setForm((current) => {
      const category = categories.items.find((c) => c.id === categoryId);
      const keepSpecialized = category?.specialized?.some((s) => s.id === current.specializedCategoryId);
      return { ...current, categoryId, specializedCategoryId: keepSpecialized ? current.specializedCategoryId : "" };
    });
    clearError("categoryId");
    clearError("specializedCategoryId");
  };

  const selectSeries = (series) => {
    setForm((current) => {
      const next = { ...current, series: { id: series.id, name: series.name, category: series.category || null } };
      // Fill in the series' category when the post has none yet.
      const seriesCategoryId = series.category?.id;
      if (!current.categoryId && seriesCategoryId && categories.items.some((c) => c.id === seriesCategoryId)) {
        next.categoryId = seriesCategoryId;
      }
      return next;
    });
    clearError("seriesId");
    showToast("News series selected.", "success", `${series.name} is linked to this post.`);
  };

  /* ---------- Errors ---------- */

  const showFieldErrors = (fieldErrors) => {
    setErrors(fieldErrors);
    const first = FIELD_ORDER.find((field) => fieldErrors[field]);
    if (!first) return;
    requestAnimationFrame(() => {
      const target = document.getElementById(SCROLL_TARGET[first] || first);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      if (target && typeof target.focus === "function" && target.tabIndex >= 0) target.focus({ preventScroll: true });
    });
  };

  /** Shows a failed save, publish or schedule. Returns the field errors it showed, if any. */
  const handleActionError = (error) => {
    if (handleAuthError(error)) return null;
    const fieldErrors = mapServerFieldErrors((error.details || []).filter((d) => FIELD_ORDER.includes(d.field)));
    if (Object.keys(fieldErrors).length && error.status !== 409) {
      showFieldErrors(fieldErrors);
      showToast(
        error.status === 404 ? error.apiMessage : "Please fix the highlighted fields.",
        "error",
        error.status === 404 ? "" : listProblems(fieldErrors),
      );
      return fieldErrors;
    }
    if (error.status === 409 && error.details?.some((d) => d.message === "POST_ALREADY_PUBLISHED")) {
      showToast(error.apiMessage, "error");
      if (postIdRef.current) loadDraft(postIdRef.current);
      return null;
    }
    showToast(error.status === 409 ? error.apiMessage : error.message, "error");
    return null;
  };

  /* ---------- Actions ---------- */

  /** Creates the draft the first time, then updates it. Resolves the post id. */
  const save = async () => {
    const payload = toNewsPostPayload(form);
    const key = JSON.stringify(payload);
    if (postIdRef.current) {
      const detail = await updateNewsPost(postIdRef.current, payload);
      if (detail?.status) setPost((p) => ({ ...p, status: detail.status, scheduledAt: detail.scheduledAt ?? p.scheduledAt }));
    } else {
      const created = await createNewsPost(payload);
      postIdRef.current = created.id;
      setPost({ id: created.id, status: created.status || "DRAFT", scheduledAt: null, failureReason: null });
      router.replace(`${pathname}?draft=${encodeURIComponent(created.id)}`, { scroll: false });
    }
    savedKey.current = key;
    return postIdRef.current;
  };

  const saveDraft = async () => {
    setBusy("draft");
    try {
      await save();
      setErrors({});
      showToast(post.status === "SCHEDULED" ? "Changes saved." : "Draft saved.", "success");
    } catch (error) {
      handleActionError(error);
    } finally {
      setBusy(null);
    }
  };

  /** Problems the browser can see before asking the server; shows them and returns false. */
  const readyToGo = () => {
    const issues = findPublishIssues(form, categories.status === "ready" ? categories.items : []);
    if (!Object.keys(issues).length) return true;
    showFieldErrors(issues);
    showToast("Please fix the highlighted fields.", "error", listProblems(issues));
    return false;
  };

  const publish = async () => {
    if (!readyToGo()) return;
    setBusy("publish");
    try {
      const id = await save();
      await publishNewsPost(id);
      showToast("News post published.", "success", "It's now live in your Pintree feed.");
      startNew({ finished: true });
      router.replace(PAGE_PATH, { scroll: false });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      handleActionError(error);
    } finally {
      setBusy(null);
    }
  };

  const openSchedule = () => {
    if (!readyToGo()) return;
    setScheduleErrors({});
    setScheduleOpen(true);
  };

  const confirmSchedule = async ({ date, time }) => {
    setBusy("schedule");
    setScheduleErrors({});
    try {
      const id = await save();
      const result = await scheduleNewsPost(id, { date, time });
      setScheduleOpen(false);
      setPost((p) => ({ ...p, status: "SCHEDULED", scheduledAt: result.scheduledAt }));
      setScheduleResult(result);
      showToast("News post scheduled successfully.", "success");
    } catch (error) {
      if (handleAuthError(error)) return;
      const details = error.details || [];
      const timeErrors = mapServerFieldErrors(details.filter((d) => SCHEDULE_FIELDS.includes(d.field)));
      if (Object.keys(timeErrors).length) {
        setScheduleErrors(timeErrors);
      } else if (details.some((d) => FIELD_ORDER.includes(d.field)) && error.status !== 409) {
        setScheduleOpen(false);
        handleActionError(error);
      } else {
        setScheduleErrors({ form: error.status === 409 ? error.apiMessage : error.message });
      }
    } finally {
      setBusy(null);
    }
  };

  const finishScheduled = () => {
    setScheduleResult(null);
    startNew({ finished: true });
    router.replace(PAGE_PATH, { scroll: false });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const moveToDrafts = async () => {
    if (!postIdRef.current) return;
    setBusy("unschedule");
    try {
      const detail = await unscheduleNewsPost(postIdRef.current);
      setPost((p) => ({ ...p, status: detail?.status || "DRAFT", scheduledAt: null, failureReason: null }));
      showToast("News post moved to drafts.", "success");
    } catch (error) {
      handleActionError(error);
    } finally {
      setBusy(null);
    }
  };

  const verifyYoutube = async () => {
    const url = form.youtubeUrl.trim();
    if (!url) {
      showFieldErrors({ youtubeUrl: "Add a YouTube link" });
      return;
    }
    setYoutubeCheck({ status: "checking", message: "" });
    try {
      const video = await previewYoutubeVideo(url);
      if (video?.available === false) {
        setYoutubeCheck({ status: "error", message: "This video isn't available. Check that it's public." });
        setForm((f) => ({ ...f, youtube: null }));
        return;
      }
      setForm((f) => ({
        ...f,
        headline: f.headline.trim() ? f.headline : headlineFromTitle(video.title),
        youtube: { videoId: video.videoId, title: video.title || "", thumbnailUrl: video.thumbnailUrl || null },
      }));
      clearError("youtubeUrl");
      if (video.title) clearError("headline");
      setYoutubeCheck({ status: "ok", message: video.title || "" });
    } catch (error) {
      if (handleAuthError(error)) return;
      setYoutubeCheck({ status: "error", message: error.message });
      setForm((f) => ({ ...f, youtube: null }));
    }
  };

  /* ---------- Render ---------- */

  const working = Boolean(busy);
  const isArticle = form.format === "ARTICLE";
  const isScheduled = post.status === "SCHEDULED";
  const scheduledLabel = useMemo(() => {
    if (!post.scheduledAt) return "";
    const { date, time } = zonedParts(new Date(post.scheduledAt), timeZone);
    const abbreviation = zoneAbbreviation(me?.timeZoneName);
    return `${formatDateLabel(date)} at ${formatTime12(time)}${abbreviation ? ` (${abbreviation})` : ""}`;
  }, [post.scheduledAt, timeZone, me?.timeZoneName]);
  const scheduleInitial = useMemo(
    () => (post.scheduledAt ? zonedParts(new Date(post.scheduledAt), timeZone) : null),
    [post.scheduledAt, timeZone],
  );

  const header = (
    <div className="flex flex-col gap-1">
      <Link href="/publisher/posts" className="inline-flex items-center gap-1 w-fit text-[13px] font-medium text-[#204654] hover:underline">
        <MIcon name="arrow_back" size={16} /> News Posts
      </Link>
      <h1 className="text-[30px] sm:text-[34px] font-bold text-[#202020] tracking-tight leading-tight">
        {post.id ? (isScheduled ? "Edit Scheduled Post" : "Edit Draft") : "Create News Post"}
      </h1>
      <p className="text-[14px] text-[#525252] leading-relaxed">
        Compose your news story, organise it and publish it to your Pintree audience.
      </p>
    </div>
  );

  const headlineField = (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor="headline" required>
        Headline
      </FieldLabel>
      <input
        id="headline"
        type="text"
        value={form.headline}
        maxLength={HEADLINE_MAX}
        disabled={working}
        onChange={(event) => update("headline", event.target.value)}
        placeholder="Enter a compelling news headline..."
        aria-invalid={Boolean(errors.headline) || undefined}
        aria-describedby={describedBy(errors, "headline")}
        className={`${inputClass(Boolean(errors.headline))} h-11 px-3.5`}
      />
      <FieldError id="headline-error" message={errors.headline} />
      <CharCounter value={form.headline} max={HEADLINE_MAX} />
    </div>
  );

  if (loadState === "loading") {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <PageSkeleton />
      </div>
    );
  }

  if (loadState === "notfound" || loadState === "error" || loadState === "published") {
    const content = {
      notfound: { icon: "search_off", title: "We couldn't find this draft", body: "It may have been deleted. Start a new post instead." },
      error: { icon: "cloud_off", title: "We couldn't load this draft", body: "Check your connection and try again." },
      published: { icon: "task_alt", title: "This post is already published", body: "Published posts can't be edited here. Start a new post instead." },
    }[loadState];
    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 flex flex-col items-center text-center gap-3">
          <span className="w-12 h-12 rounded-full bg-[#204654]/10 text-[#204654] flex items-center justify-center">
            <MIcon name={content.icon} size={24} />
          </span>
          <h2 className="text-[18px] font-semibold text-[#131313]">{content.title}</h2>
          <p className="text-[14px] text-[#525252]">{content.body}</p>
          <div className="flex gap-3 mt-2">
            {loadState === "error" ? (
              <button type="button" onClick={() => loadDraft(draftParam)} className={secondaryButtonClass}>
                Try again
              </button>
            ) : null}
            <Link href={PAGE_PATH} className={primaryButtonClass}>
              Create a new post
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full gap-6">
      {header}

      {isScheduled ? (
        <Notice
          icon="event_upcoming"
          title={`Scheduled for ${scheduledLabel}`}
          actions={
            <button type="button" onClick={moveToDrafts} disabled={working} className={secondaryButtonClass}>
              {busy === "unschedule" ? <MIcon name="progress_activity" size={16} className="animate-spin" /> : <MIcon name="undo" size={16} />}
              Move to Drafts
            </button>
          }
        >
          Changes you save stay on the schedule. The post must stay ready to publish.
        </Notice>
      ) : null}
      {post.status === "FAILED" ? (
        <Notice icon="error" tone="error" title="This post couldn't be published at its scheduled time">
          {post.failureReason || "Review it, then publish it now or schedule it again."}
        </Notice>
      ) : null}

      <div className="flex flex-col lg:flex-row items-start gap-6 w-full">
        {/* Composer */}
        <div className="w-full lg:w-[56%] flex flex-col gap-6 min-w-0">
          <SectionCard number="01" title="Choose Post Format" id="post-format">
            <div role="radiogroup" aria-label="Post format" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ChoiceCard
                selected={isArticle}
                onSelect={() => update("format", "ARTICLE")}
                disabled={working}
                icon="newspaper"
                title="Article News Post"
                description="Publish a complete news article with headline, summary and detailed content."
              />
              <ChoiceCard
                selected={!isArticle}
                onSelect={() => update("format", "YOUTUBE")}
                disabled={working}
                icon="smart_display"
                title="YouTube News Post"
                description="Share news through a YouTube video with a supporting caption."
              />
            </div>
          </SectionCard>

          <SectionCard number="02" title="Publishing Arrangement" id="post-arrangement">
            <div role="radiogroup" aria-label="Publishing arrangement" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <ChoiceCard
                compact
                selected={form.arrangement === "INDEPENDENT"}
                onSelect={() => {
                  update("arrangement", "INDEPENDENT");
                  clearError("seriesId");
                }}
                disabled={working}
                icon="article"
                title="Independent News Post"
                description="Standalone story in your feed"
              />
              <ChoiceCard
                compact
                selected={form.arrangement === "SERIES"}
                onSelect={() => update("arrangement", "SERIES")}
                disabled={working}
                icon="layers"
                title="News Series Post"
                description="Part of an ongoing coverage series"
              />
            </div>
            {form.arrangement === "SERIES" ? (
              <SeriesPanel
                selected={form.series}
                onSelect={selectSeries}
                onClear={() => update("series", null)}
                onOpenFind={() => setFindOpen(true)}
                onOpenCreate={() => setCreateOpen(true)}
                error={errors.seriesId}
                onAuthError={handleAuthError}
                disabled={working}
              />
            ) : null}
          </SectionCard>

          <SectionCard number="03" title="News Content">
            {isArticle ? (
              <div className="flex flex-col gap-4">
                {headlineField}

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="summary" required>
                    Short Summary
                  </FieldLabel>
                  <textarea
                    id="summary"
                    rows={3}
                    value={form.summary}
                    maxLength={SUMMARY_MAX}
                    disabled={working}
                    onChange={(event) => update("summary", event.target.value)}
                    placeholder="Write a brief introduction to the news story..."
                    aria-invalid={Boolean(errors.summary) || undefined}
                    aria-describedby={describedBy(errors, "summary")}
                    className={`${inputClass(Boolean(errors.summary))} p-3.5 resize-none`}
                  />
                  <FieldError id="summary-error" message={errors.summary} />
                  <CharCounter value={form.summary} max={SUMMARY_MAX} />
                </div>

                <div id="readMode" className="flex flex-col gap-2.5">
                  <FieldLabel id="readMode-label" required>
                    Where should readers access the full story?
                  </FieldLabel>
                  <div role="radiogroup" aria-labelledby="readMode-label" className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { value: "PINTREE", icon: "menu_book", title: "Publish on Pintree", text: "Publish the full story inside the Pintree app." },
                      { value: "EXTERNAL", icon: "open_in_new", title: "Redirect to Website", text: "Send readers to your website to read the full story." },
                    ].map((option) => {
                      const selected = form.readMode === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={working}
                          onClick={() => {
                            update("readMode", option.value);
                            clearError("bodyHtml");
                            clearError("externalUrl");
                          }}
                          className={`text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex flex-col gap-1.5 h-full ${
                            selected ? "border-2 border-[#204654] bg-[#204654]/[0.04]" : "border border-[#E5E5E5] bg-white hover:border-[#A3A3A3]"
                          }`}
                        >
                          <span className="flex items-center justify-between">
                            <span className="flex items-center gap-2">
                              <MIcon name={option.icon} size={20} className={selected ? "text-[#204654]" : "text-[#525252]"} />
                              <span className="text-[14px] font-semibold text-[#131313]">{option.title}</span>
                            </span>
                            <span className={`w-4 h-4 rounded-full bg-white shrink-0 ${selected ? "border-4 border-[#204654]" : "border border-[#D4D4D4]"}`} />
                          </span>
                          <span className="text-[12px] text-[#525252] leading-snug">{option.text}</span>
                        </button>
                      );
                    })}
                  </div>
                  <FieldError id="readMode-error" message={errors.readMode} />
                </div>

                {form.readMode === "EXTERNAL" ? (
                  <div className="flex flex-col gap-1.5">
                    <FieldLabel htmlFor="externalUrl" required>
                      External Article URL
                    </FieldLabel>
                    <div className="relative flex items-center w-full">
                      <MIcon name="link" size={18} className="text-[#777777] absolute left-3.5 pointer-events-none" />
                      <input
                        id="externalUrl"
                        type="url"
                        inputMode="url"
                        value={form.externalUrl}
                        disabled={working}
                        onChange={(event) => update("externalUrl", event.target.value)}
                        placeholder="https://www.example.com/news/article-title"
                        aria-invalid={Boolean(errors.externalUrl) || undefined}
                        aria-describedby={errors.externalUrl ? "externalUrl-error" : "externalUrl-help"}
                        className={`${inputClass(Boolean(errors.externalUrl))} h-11 pl-10 pr-3.5`}
                      />
                    </div>
                    {errors.externalUrl ? (
                      <FieldError id="externalUrl-error" message={errors.externalUrl} />
                    ) : (
                      <span id="externalUrl-help" className="text-[12px] text-[#777777]">
                        Readers tapping on this post will be directed to your external website.
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    <FieldLabel htmlFor="bodyHtml" required>
                      Detailed Article
                    </FieldLabel>
                    <RichTextEditor
                      key={editorKey}
                      id="bodyHtml"
                      initialHtml={form.bodyHtml}
                      onChange={(html) => update("bodyHtml", html)}
                      onError={(message, error) => {
                        if (!handleAuthError(error)) showToast(message, "error");
                      }}
                      hasError={Boolean(errors.bodyHtml)}
                      describedBy={describedBy(errors, "bodyHtml")}
                      disabled={working}
                    />
                    <FieldError id="bodyHtml-error" message={errors.bodyHtml} />
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="youtubeUrl" required>
                    YouTube Video URL
                  </FieldLabel>
                  <div className="relative flex items-center w-full">
                    <input
                      id="youtubeUrl"
                      type="url"
                      inputMode="url"
                      value={form.youtubeUrl}
                      disabled={working}
                      onChange={(event) => {
                        const value = event.target.value;
                        setForm((f) => ({ ...f, youtubeUrl: value, youtube: null }));
                        clearError("youtubeUrl");
                        setYoutubeCheck({ status: "idle", message: "" });
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          verifyYoutube();
                        }
                      }}
                      placeholder="https://www.youtube.com/watch?v=..."
                      aria-invalid={Boolean(errors.youtubeUrl) || youtubeCheck.status === "error" || undefined}
                      aria-describedby="youtubeUrl-status"
                      className={`${inputClass(Boolean(errors.youtubeUrl) || youtubeCheck.status === "error")} h-11 pl-3.5 pr-24`}
                    />
                    <button
                      type="button"
                      onClick={verifyYoutube}
                      disabled={working || youtubeCheck.status === "checking" || !form.youtubeUrl.trim()}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 px-3.5 rounded-md bg-[#204654] hover:bg-[#183641] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1"
                    >
                      {youtubeCheck.status === "checking" ? <MIcon name="progress_activity" size={14} className="animate-spin" /> : null}
                      {youtubeCheck.status === "ok" ? "Verified" : "Verify"}
                    </button>
                  </div>
                  <span id="youtubeUrl-status" role={errors.youtubeUrl || youtubeCheck.status === "error" ? "alert" : undefined}>
                    {errors.youtubeUrl ? (
                      <FieldError message={errors.youtubeUrl} />
                    ) : youtubeCheck.status === "error" ? (
                      <FieldError message={youtubeCheck.message} />
                    ) : youtubeCheck.status === "ok" ? (
                      <span className="text-[12px] text-[#15803D] flex items-center gap-1">
                        <MIcon name="check_circle" size={14} />
                        {youtubeCheck.message ? `Video found: ${youtubeCheck.message}` : "Video found."}
                      </span>
                    ) : (
                      <span className="text-[12px] text-[#777777]">
                        Paste a valid YouTube watch or youtu.be link to generate a thumbnail preview.
                      </span>
                    )}
                  </span>
                </div>

                {headlineField}

                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="summary" required>
                    News Caption
                  </FieldLabel>
                  <textarea
                    id="summary"
                    rows={3}
                    value={form.summary}
                    maxLength={SUMMARY_MAX}
                    disabled={working}
                    onChange={(event) => update("summary", event.target.value)}
                    placeholder="Write a supporting caption for this video news report..."
                    aria-invalid={Boolean(errors.summary) || undefined}
                    aria-describedby={describedBy(errors, "summary")}
                    className={`${inputClass(Boolean(errors.summary))} p-3.5 resize-none`}
                  />
                  <FieldError id="summary-error" message={errors.summary} />
                  <CharCounter value={form.summary} max={SUMMARY_MAX} />
                </div>
              </div>
            )}
          </SectionCard>

          {isArticle ? (
            <SectionCard number="04" title="Featured Media / Asset Image" id="featured-media-section">
              <FeaturedImageField
                value={form.featuredImage}
                onChange={(image) => {
                  update("featuredImage", image);
                  clearError("featuredImageId");
                  if (!image) clearError("imageAltText");
                }}
                onUploadError={handleAuthError}
                error={errors.featuredImageId}
                disabled={working}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="imageCaption" hint="(Optional)">
                    Image Caption
                  </FieldLabel>
                  <input
                    id="imageCaption"
                    type="text"
                    value={form.imageCaption}
                    maxLength={IMAGE_CAPTION_MAX}
                    disabled={working}
                    onChange={(event) => update("imageCaption", event.target.value)}
                    placeholder="e.g., Photo credit or location"
                    aria-invalid={Boolean(errors.imageCaption) || undefined}
                    aria-describedby={describedBy(errors, "imageCaption")}
                    className={`${inputClass(Boolean(errors.imageCaption))} h-10 px-3 text-[13px]`}
                  />
                  <FieldError id="imageCaption-error" message={errors.imageCaption} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <FieldLabel htmlFor="imageAltText" required={Boolean(form.featuredImage)}>
                    Image Alt Text
                  </FieldLabel>
                  <input
                    id="imageAltText"
                    type="text"
                    value={form.imageAltText}
                    maxLength={IMAGE_ALT_MAX}
                    disabled={working}
                    onChange={(event) => update("imageAltText", event.target.value)}
                    placeholder="Describe the image for accessibility"
                    aria-invalid={Boolean(errors.imageAltText) || undefined}
                    aria-describedby={describedBy(errors, "imageAltText")}
                    className={`${inputClass(Boolean(errors.imageAltText))} h-10 px-3 text-[13px]`}
                  />
                  <FieldError id="imageAltText-error" message={errors.imageAltText} />
                </div>
              </div>
            </SectionCard>
          ) : null}

          <SectionCard number={isArticle ? "05" : "04"} title="Category & Keywords">
            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="categoryId" required>
                  News Category
                </FieldLabel>
                {categories.status === "error" ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[13px] text-[#B91C1C]">
                    <span>{categories.error}</span>
                    <button type="button" onClick={loadCategories} className="font-medium text-[#204654] cursor-pointer">
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="relative flex items-center w-full">
                    <select
                      id="categoryId"
                      value={form.categoryId}
                      disabled={working || categories.status !== "ready"}
                      onChange={(event) => changeCategory(event.target.value)}
                      aria-invalid={Boolean(errors.categoryId) || undefined}
                      aria-describedby={describedBy(errors, "categoryId")}
                      className={`${inputClass(Boolean(errors.categoryId))} h-10 px-3 pr-10 text-[13px] appearance-none cursor-pointer disabled:bg-[#F7F7F7]`}
                    >
                      <option value="">{categories.status === "loading" ? "Loading categories…" : "Choose a news category"}</option>
                      {categories.items.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                      {/* A draft can point at a category that was turned off since. */}
                      {form.categoryId && categories.status === "ready" && !activeCategory ? (
                        <option value={form.categoryId}>Turned off category</option>
                      ) : null}
                    </select>
                    <MIcon name="expand_more" size={20} className="text-[#777777] absolute right-3 pointer-events-none" />
                  </div>
                )}
                <FieldError id="categoryId-error" message={errors.categoryId} />
                {categories.status === "ready" && categories.items.length === 0 ? (
                  <span className="text-[12px] text-[#777777]">
                    No categories are turned on for your publication.{" "}
                    <Link href="/publisher/categories" className="text-[#204654] font-medium hover:underline">
                      Manage Categories
                    </Link>
                  </span>
                ) : null}
              </div>

              {activeCategory ? (
                <div id="specializedCategoryId" className="flex flex-col gap-2.5">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5">
                      <span id="specialized-label" className="text-[13px] font-medium text-[#131313]">
                        Specialized Categories
                      </span>
                      <span className="text-[12px] text-[#777777]">(Optional · Single Selection)</span>
                    </div>
                    <span className="text-[12px] text-[#777777]">Select a specialized category to make your news more targeted.</span>
                  </div>
                  {specializedOptions.length ? (
                    <div role="radiogroup" aria-labelledby="specialized-label" className="flex flex-wrap items-center gap-2 pt-1">
                      {specializedOptions.map((option) => {
                        const selected = form.specializedCategoryId === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            disabled={working}
                            // Click the chosen chip again to clear it: the field is optional.
                            onClick={() => update("specializedCategoryId", selected ? "" : option.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                              selected
                                ? "bg-[#204654] border-[#204654] text-white"
                                : "bg-white border-[#E5E5E5] text-[#525252] hover:border-[#204654] hover:text-[#204654]"
                            }`}
                          >
                            {selected ? <MIcon name="check" size={14} /> : null}
                            {option.name}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-[12px] text-[#A3A3A3]">This category has no specialized categories.</span>
                  )}
                  <FieldError id="specializedCategoryId-error" message={errors.specializedCategoryId} />
                </div>
              ) : null}

              <div id="keywords" className="flex flex-col gap-2.5 pt-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="keyword-input" className="text-[13px] font-medium text-[#131313]">
                      Keywords
                    </label>
                    <span className="text-[12px] text-[#777777]">(Optional · Max 6)</span>
                  </div>
                  <span className="text-[12px] text-[#777777]">{keywordsRemainingLabel(form.keywords.length)}</span>
                </div>
                <KeywordInput id="keyword-input" value={form.keywords} onChange={(keywords) => update("keywords", keywords)} disabled={working} />
                <FieldError id="keywords-error" message={errors.keywords} />
              </div>
            </div>
          </SectionCard>

          <section className="rounded-xl bg-white border border-[#E5E5E5] p-6 flex flex-col gap-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onClick={saveDraft} disabled={working} className={secondaryButtonClass}>
                {busy === "draft" ? <MIcon name="progress_activity" size={16} className="animate-spin" /> : null}
                {busy === "draft" ? "Saving…" : isScheduled ? "Save Changes" : "Save as Draft"}
              </button>
              <div className="flex items-center gap-3">
                <button type="button" onClick={openSchedule} disabled={working} className={secondaryButtonClass}>
                  <MIcon name="schedule" size={17} />
                  {isScheduled ? "Reschedule" : "Schedule Post"}
                </button>
                <button type="button" onClick={publish} disabled={working} className={primaryButtonClass}>
                  {busy === "publish" ? <MIcon name="progress_activity" size={16} className="animate-spin" /> : null}
                  {busy === "publish" ? "Publishing…" : isScheduled ? "Publish Now" : "Publish"}
                </button>
              </div>
            </div>
            <span className="text-[12px] text-[#777777]" aria-live="polite">
              {dirty ? "You have unsaved changes." : post.id ? "All changes saved." : "\u00a0"}
            </span>
          </section>
        </div>

        {/* Preview */}
        <div className="w-full lg:w-[44%] lg:sticky lg:top-[96px]">
          <FeedPreview me={me} form={form} categoryName={activeCategory?.name || ""} specializedName={specializedName} />
        </div>
      </div>

      <FindSeriesModal
        open={findOpen}
        onClose={() => setFindOpen(false)}
        selectedId={form.series?.id}
        onSelect={selectSeries}
        onAuthError={handleAuthError}
      />
      <CreateSeriesModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        categories={categories.items}
        defaultCategoryId={form.categoryId}
        onAuthError={handleAuthError}
        onCreated={(series) => {
          setCreateOpen(false);
          setForm((current) => ({
            ...current,
            series: { id: series.id, name: series.name, category: series.category || null },
            categoryId: current.categoryId || series.category?.id || "",
          }));
          clearError("seriesId");
          showToast("News series created successfully.", "success", "You can now attach news posts to this series.");
        }}
      />
      <ScheduleModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        onConfirm={confirmSchedule}
        busy={busy === "schedule"}
        errors={scheduleErrors}
        timeZone={timeZone}
        timeZoneLabel={me?.timeZoneLabel}
        timeZoneName={me?.timeZoneName}
        initial={scheduleInitial}
      />
      <ScheduledSuccessModal result={scheduleResult} onDone={finishScheduled} />
    </div>
  );
}
