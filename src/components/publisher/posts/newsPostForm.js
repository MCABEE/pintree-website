/**
 * Create News Post: form state, the payload for POST/PUT /news-media/posts, the publish checks the
 * server also runs (so problems show before a round trip), and date/time helpers for scheduling.
 */

export const HEADLINE_MAX = 80;
export const SUMMARY_MAX = 180;
export const IMAGE_CAPTION_MAX = 200;
export const IMAGE_ALT_MAX = 250;
export const KEYWORDS_MAX = 6;
export const KEYWORD_MAX_LENGTH = 40;
export const SERIES_NAME_MAX = 120;

export const emptyNewsPostForm = () => ({
  format: "ARTICLE",
  arrangement: "INDEPENDENT",
  /** `{ id, name, category: { id, name } }` */
  series: null,
  headline: "",
  /** The article summary, or the YouTube "News Caption". */
  summary: "",
  readMode: "PINTREE",
  bodyHtml: "",
  externalUrl: "",
  youtubeUrl: "",
  /** Result of the Verify button: `{ videoId, title, thumbnailUrl }` */
  youtube: null,
  /** `{ id, url }` */
  featuredImage: null,
  imageCaption: "",
  imageAltText: "",
  categoryId: "",
  specializedCategoryId: "",
  keywords: [],
});

const textOrNull = (value) => {
  const text = String(value ?? "").trim();
  return text || null;
};

/** Text of an HTML fragment, for "is the article empty?". */
export function htmlHasContent(html) {
  if (!html) return false;
  if (/<img\b/i.test(html)) return true;
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .trim();
  return text.length > 0;
}

/** A video's title as a headline, cut to the allowed length without splitting an emoji. */
export const headlineFromTitle = (title) =>
  String(title ?? "")
    .trim()
    .slice(0, HEADLINE_MAX)
    .replace(/[\uD800-\uDBFF]$/, "");

/**
 * Body for POST /posts and PUT /posts/:id. Every field is sent, so a blank field clears it.
 * Links typed for the other format or read mode are kept only when they work: the server refuses a wrong
 * link, and the publisher could not see which field to fix.
 */
export function toNewsPostPayload(form) {
  const isSeries = form.arrangement === "SERIES";
  const isArticle = form.format === "ARTICLE";
  const externalUrl = textOrNull(form.externalUrl);
  const showsExternalUrl = isArticle && form.readMode === "EXTERNAL";
  return {
    format: form.format,
    arrangement: form.arrangement,
    seriesId: isSeries ? form.series?.id || null : null,
    headline: textOrNull(form.headline),
    summary: textOrNull(form.summary),
    readMode: form.readMode || null,
    bodyHtml: htmlHasContent(form.bodyHtml) ? form.bodyHtml : null,
    externalUrl: showsExternalUrl || isHttpUrl(externalUrl) ? externalUrl : null,
    youtubeUrl: !isArticle || form.youtube ? textOrNull(form.youtubeUrl) : null,
    featuredImageId: form.featuredImage?.id || null,
    imageCaption: textOrNull(form.imageCaption),
    imageAltText: textOrNull(form.imageAltText),
    categoryId: form.categoryId || null,
    specializedCategoryId: form.specializedCategoryId || null,
    keywords: form.keywords,
  };
}

/** GET /posts/:id → form state. */
export function newsPostDetailToForm(detail) {
  const empty = emptyNewsPostForm();
  if (!detail) return empty;
  return {
    ...empty,
    format: detail.format || "ARTICLE",
    arrangement: detail.arrangement || "INDEPENDENT",
    series: detail.series ? { id: detail.series.id, name: detail.series.name, category: null } : null,
    headline: detail.headline || "",
    summary: detail.summary || "",
    readMode: detail.readMode || "PINTREE",
    bodyHtml: detail.bodyHtml || "",
    externalUrl: detail.externalUrl || "",
    youtubeUrl: detail.youtubeUrl || "",
    youtube: detail.youtube
      ? { videoId: detail.youtube.videoId, title: detail.youtube.title, thumbnailUrl: detail.youtube.thumbnailUrl }
      : null,
    featuredImage: detail.featuredImage ? { id: detail.featuredImage.id, url: detail.featuredImage.url } : null,
    imageCaption: detail.imageCaption || "",
    imageAltText: detail.imageAltText || "",
    categoryId: detail.categoryId || "",
    specializedCategoryId: detail.specializedCategoryId || "",
    keywords: Array.isArray(detail.keywords) ? detail.keywords : [],
  };
}

const isHttpUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

/**
 * The rules the server runs on publish and schedule (it re-checks everything, including whether the
 * category, series and image still exist). Returns `{ field: message }`; empty when ready.
 */
export function findPublishIssues(form, categories = []) {
  const issues = {};
  const isArticle = form.format === "ARTICLE";

  if (!form.headline.trim()) issues.headline = "Enter a headline";
  if (!form.summary.trim()) issues.summary = isArticle ? "Enter a summary" : "Enter a news caption";

  if (isArticle) {
    if (form.readMode === "PINTREE" && !htmlHasContent(form.bodyHtml)) issues.bodyHtml = "Write the full story";
    if (form.readMode === "EXTERNAL") {
      if (!form.externalUrl.trim()) issues.externalUrl = "Enter the link to the story on your website";
      else if (!isHttpUrl(form.externalUrl.trim())) issues.externalUrl = "Enter a link that starts with http:// or https://";
    }
    if (form.featuredImage && !form.imageAltText.trim()) issues.imageAltText = "Add alt text for the featured image";
  } else if (!form.youtubeUrl.trim()) {
    issues.youtubeUrl = "Add a YouTube link";
  }

  if (!form.categoryId) issues.categoryId = "Choose a news category";
  else if (categories.length && !categories.some((c) => c.id === form.categoryId)) {
    issues.categoryId = "This category is turned off for your publication. Choose another one.";
  }

  if (form.arrangement === "SERIES" && !form.series) issues.seriesId = "Choose a news series";
  return issues;
}

/** Server field names → the fields this form shows them under. */
export function mapServerFieldErrors(details = []) {
  const errors = {};
  details.forEach(({ field, message }) => {
    if (!field || errors[field]) return;
    errors[field] = message;
  });
  return errors;
}

/** Where each field sits on the page, top to bottom, for scrolling to the first error. */
export const FIELD_ORDER = [
  "format",
  "arrangement",
  "seriesId",
  "headline",
  "summary",
  "readMode",
  "bodyHtml",
  "externalUrl",
  "youtubeUrl",
  "featuredImageId",
  "imageCaption",
  "imageAltText",
  "categoryId",
  "specializedCategoryId",
  "keywords",
];

/** Trims, collapses spaces and drops a duplicate (any case). Returns `{ keywords, error }`. */
export function addKeyword(list, raw) {
  const keyword = String(raw ?? "")
    .trim()
    .replace(/^#+/, "")
    .replace(/\s+/g, " ");
  if (!keyword) return { keywords: list, error: "" };
  if (list.length >= KEYWORDS_MAX) return { keywords: list, error: `You can add up to ${KEYWORDS_MAX} keywords.` };
  if (keyword.length > KEYWORD_MAX_LENGTH) {
    return { keywords: list, error: `A keyword can have at most ${KEYWORD_MAX_LENGTH} characters.` };
  }
  if (list.some((k) => k.toLowerCase() === keyword.toLowerCase())) {
    return { keywords: list, error: "That keyword is already added." };
  }
  return { keywords: [...list, keyword], error: "" };
}

/* ---------- Dates and times ---------- */

const pad2 = (n) => String(n).padStart(2, "0");

/** `{ date: 'YYYY-MM-DD', time: 'HH:mm' }` of an instant on the wall clock of `timeZone`. */
export function zonedParts(instant, timeZone) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(instant);
    const get = (type) => parts.find((p) => p.type === type)?.value || "00";
    return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
  } catch {
    return zonedParts(instant, "UTC");
  }
}

/** Default for the Schedule modal: about an hour from now, on a 5-minute mark, in `timeZone`. */
export function defaultScheduleSlot(timeZone, now = new Date()) {
  const later = new Date(now.getTime() + 60 * 60 * 1000);
  later.setUTCMinutes(Math.ceil(later.getUTCMinutes() / 5) * 5, 0, 0);
  return zonedParts(later, timeZone);
}

/** "09:30" → `{ hour: '09', minute: '30', period: 'AM' }` */
export function to12Hour(time24) {
  const [h, m] = String(time24 || "00:00").split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return { hour: pad2(hour), minute: pad2(m || 0), period };
}

/** `{ hour: '09', minute: '30', period: 'PM' }` → "21:30" */
export function to24Hour({ hour, minute, period }) {
  let h = Number(hour) % 12;
  if (period === "PM") h += 12;
  return `${pad2(h)}:${pad2(Number(minute) || 0)}`;
}

/** "2026-05-24" → "May 24, 2026" */
export function formatDateLabel(date) {
  const [y, m, d] = String(date || "").split("-").map(Number);
  if (!y || !m || !d) return "";
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** "21:30" → "09:30 PM" */
export function formatTime12(time24) {
  const { hour, minute, period } = to12Hour(time24);
  return `${hour}:${minute} ${period}`;
}

/** "India Standard Time (IST)" → "IST" */
export function zoneAbbreviation(timeZoneName) {
  const match = /\(([^)]+)\)\s*$/.exec(timeZoneName || "");
  return match ? match[1] : timeZoneName || "";
}

/** "just now", "5 minutes ago", "yesterday", "3 days ago", "May 2, 2026". */
export function relativeTime(value, now = Date.now()) {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const minutes = Math.round((now - then) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(then).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export const postsCountLabel = (count) => `${count || 0} post${count === 1 ? "" : "s"}`;
