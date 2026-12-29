/**
 * News & Media publisher dashboard API client: /v1/news-media/*
 * Every call needs the logged-in News & Media account's token; the server answers 403 for any other account.
 */

import { USER_API_BASE } from "@/config/api";
import { authenticatedFetch, getValidAccessToken } from "./auth";

const BASE = `${USER_API_BASE}/news-media`;

/** `error.details` from the server as a list: `[{ field, message }]` (it may send one object or a list). */
function detailList(details) {
  const list = Array.isArray(details) ? details : details && typeof details === "object" ? [details] : [];
  return list.filter((d) => d && typeof d.message === "string");
}

/**
 * Error with the HTTP status, so callers can tell "not a publisher" (403) from "logged out" (401).
 * `error.details` keeps the field errors (`[{ field, message }]`) for forms; `error.apiMessage` is the
 * server's own summary line.
 */
function apiError(res, json, fallback) {
  const details = detailList(json?.error?.details);
  // Validation answers (400/422) explain themselves best through their field messages; other errors
  // (404, 409) carry machine codes in details, so their summary line is the message.
  const isValidation = res?.status === 400 || res?.status === 422;
  const detailText = isValidation ? details.map((d) => d.message).join(" ") : "";
  const error = new Error(detailText || json?.message || fallback);
  error.status = res?.status ?? 0;
  error.details = details;
  error.apiMessage = json?.message || fallback;
  return error;
}

/**
 * @param {string} path  under /news-media, or a full URL
 * @param {{ method?: string, body?: object, formData?: FormData, fallback?: string }} options
 */
async function request(path, { method = "GET", body, formData, fallback = "Something went wrong. Please try again." } = {}) {
  const token = await getValidAccessToken();
  if (!token) {
    const error = new Error("Please log in to continue.");
    error.status = 401;
    throw error;
  }

  const url = /^https?:\/\//.test(path) ? path : `${BASE}${path}`;
  let init;
  if (formData) {
    // The browser sets the multipart boundary itself, so no Content-Type here.
    init = { method, body: formData };
  } else {
    init = {
      method,
      headers: { "Content-Type": "application/json" },
      ...(method === "GET" ? {} : { body: JSON.stringify(body ?? {}) }),
    };
  }

  let res;
  try {
    res = await authenticatedFetch(url, init);
  } catch {
    const error = new Error("Could not reach Pintree. Check your connection and try again.");
    error.status = 0;
    throw error;
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || json?.status === "error") throw apiError(res, json, fallback);
  return json?.data;
}

const query = (params) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") qs.set(key, String(value));
  });
  const text = qs.toString();
  return text ? `?${text}` : "";
};

/** Header data: publication name, handle, logo, followers, application status, time zone, canPublish. */
export const fetchPublisherMe = () => request("/me", { fallback: "Could not load your publication." });

/** True when the current session belongs to a News & Media account. Never throws. */
export async function isNewsPublisherSession() {
  try {
    await fetchPublisherMe();
    return true;
  } catch {
    return false;
  }
}

/* ---------- Who is using the account (one login, several people) ---------- */

export const MEMBER_ROLE_LABELS = { OWNER: "Owner", ADMIN: "Admin", EDITOR: "Editor" };

/** `{ members: [{ id, name, photoUrl, role, title }] }` */
export const fetchLoginMembers = () =>
  request("/member-login/options", { fallback: "Could not load the people who use this account." });

/** Sends a code to that person's own Pintree app: `{ challengeId, expiresInSeconds, resendCooldownSeconds }`. */
export const sendMemberCode = (memberId) =>
  request("/member-login/challenges", { method: "POST", body: { memberId }, fallback: "Could not send the code." });

/** `{ activeMember }`: this login is now used by that person. */
export const verifyMemberCode = (challengeId, code) =>
  request(`/member-login/challenges/${encodeURIComponent(challengeId)}/verify`, {
    method: "POST",
    body: { code },
    fallback: "Could not check the code.",
  });

/** Switch member: this login stays signed in, but asks again who is using it. */
export const leaveMember = () =>
  request("/member-login", { method: "DELETE", fallback: "Could not switch member. Please try again." });

/* ---------- Page Roles ---------- */

const memberPath = (id) => `/members/${encodeURIComponent(id)}`;

/** `{ members: [{ id, name, handle, photoUrl, role, title, status, invitedAt, joinedAt, invitedBy, isYou }], permissions }` */
export const fetchTeam = () => request("/members", { fallback: "Could not load the members." });

/** @param {{handle: string, role: 'ADMIN'|'EDITOR', title: string|null}} body  handle without "@" */
export const inviteMember = (body) =>
  request("/members", { method: "POST", body, fallback: "Could not send the invitation." });

/** @param {{role?: 'ADMIN'|'EDITOR', title?: string|null}} body */
export const updateMember = (id, body) =>
  request(memberPath(id), { method: "PATCH", body, fallback: "Could not save the changes." });

/** Removes a member, takes back an invitation, or leaves (own id). */
export const removeMember = (id) =>
  request(memberPath(id), { method: "DELETE", fallback: "Could not remove this member." });

/** Resolves the updated team, like fetchTeam. */
export const transferOwnership = (id) =>
  request(`${memberPath(id)}/transfer-ownership`, { method: "POST", fallback: "Could not transfer ownership." });

/**
 * Activity Log, newest first: `{ items, nextCursor, scope: 'ALL'|'OWN', people: [{ id, name }] }`.
 * @param {{memberId?: string, type?: string, cursor?: string}} params  `cursor`: nextCursor, for older entries
 */
export const fetchActivity = (params = {}) =>
  request(`/activity${query(params)}`, { fallback: "Could not load the activity." });

export const fetchCategorySummary = () =>
  request("/categories/summary", { fallback: "Could not load category counts." });

/** @param {{search?: string, status?: 'all'|'active'|'inactive', sort?: 'name_asc'|'name_desc', page?: number, limit?: number}} params */
export const fetchCategories = (params = {}) =>
  request(`/categories${query(params)}`, { fallback: "Could not load categories." });

export const fetchCategory = (id) =>
  request(`/categories/${encodeURIComponent(id)}`, { fallback: "Could not load this category." });

export const setCategoryActive = (id, active) =>
  request(`/categories/${encodeURIComponent(id)}/${active ? "activate" : "deactivate"}`, {
    method: "POST",
    fallback: active ? "Could not activate this category." : "Could not deactivate this category.",
  });

/** Categories switched on for this publication, for the composer and Create Series dropdowns. */
export const fetchActiveCategories = ({ includeSpecialized = false } = {}) =>
  request(`/categories/active${includeSpecialized ? "?include=specialized" : ""}`, {
    fallback: "Could not load your categories.",
  });

/* ---------- Application after a review ---------- */

/** Status, dates, and either the requested items (ACTION_REQUIRED) or the reason (REJECTED). */
export const fetchPublisherApplication = () =>
  request("/application", { fallback: "Could not load your application." });

/** Uploads a PDF, JPG or PNG (≤ 15MB) as `documentType`. Resolves `{ documentId, … }`; throws when it fails. */
export function uploadApplicationDocument(applicationId, file, documentType) {
  const formData = new FormData();
  formData.append("documentType", documentType);
  formData.append("file", file);
  return request(`${USER_API_BASE}/accounts/news-media/${encodeURIComponent(applicationId)}/documents`, {
    method: "POST",
    formData,
    fallback: "Could not upload the document.",
  });
}

export const deleteApplicationDocument = (applicationId, documentId) =>
  request(
    `${USER_API_BASE}/accounts/news-media/${encodeURIComponent(applicationId)}/documents/${encodeURIComponent(documentId)}`,
    { method: "DELETE", fallback: "Could not remove the document." },
  );

/** @param {{applicationId: string, items: {id: string, values: object, note: string|null, documentIds: string[]}[]}} body */
export const submitApplicationResponse = (body) =>
  request("/application/response", { method: "POST", body, fallback: "Could not submit your information." });

/* ---------- Create News Post ---------- */

export const NEWS_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const NEWS_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/**
 * Uploads a JPG, PNG or WebP (≤ 5MB). `purpose` FEATURED (featured image) or BODY (inside the article).
 * Resolves `{ id, purpose, url, key, width, height }`: send `id` as featuredImageId, or put `url` in the body.
 */
export function uploadNewsImage(file, purpose = "FEATURED") {
  const formData = new FormData();
  formData.append("file", file);
  return request(`/media/images?purpose=${encodeURIComponent(purpose)}`, {
    method: "POST",
    formData,
    fallback: "Could not upload the image.",
  });
}

/** @param {{search?: string, status?: 'ACTIVE'|'ARCHIVED'|'ALL', categoryId?: string, page?: number, limit?: number}} params */
export const fetchNewsSeries = (params = {}) =>
  request(`/series${query(params)}`, { fallback: "Could not load your news series." });

/** @param {{categoryId: string, name: string, keywords?: string[]}} body */
export const createNewsSeries = (body) =>
  request("/series", { method: "POST", body, fallback: "Could not create the news series." });

/* ---------- Dashboard numbers ---------- */

/** The server does not count reach and clicks yet: until these APIs exist (404) there is no data (null). */
const notCountedYet = (error) => {
  if (error.status === 404) return null;
  throw error;
};

/** `{ monthlyReach, avgViewsPerPost, todayReach }`, each `{ value, changePct }`. */
export const fetchDashboardSummary = () =>
  request("/dashboard/summary", { fallback: "Could not load your reach." }).catch(notCountedYet);

/**
 * `{ range, points: [{ date: 'YYYY-MM-DD', reach, clicks }], totals: { reach, reachChangePct, clicks,
 * clicksChangePct, avgReadSeconds, avgReadChangeSeconds } }`
 * @param {'7d'|'30d'|'90d'} range
 */
export const fetchPerformance = (range) =>
  request(`/dashboard/performance${query({ range })}`, { fallback: "Could not load your performance." }).catch(notCountedYet);

/** `{ items }`: news posts as in fetchNewsPosts, plus `badge` and `avgReadSeconds`. */
export const fetchPopularPosts = () =>
  request("/dashboard/popular?limit=5", { fallback: "Could not load your popular posts." }).catch(notCountedYet);

/* ---------- News Posts list ---------- */

/**
 * `{ items, counts: { all, published, scheduled, drafts, failed }, pagination }`
 * @param {{status?: string, search?: string, categoryId?: string, format?: 'ARTICLE'|'YOUTUBE', page?: number, limit?: number}} params
 *   `status`: ALL, or any of PUBLISHED, SCHEDULED, DRAFT, FAILED separated by commas
 */
export const fetchNewsPosts = (params = {}) =>
  request(`/posts${query(params)}`, { fallback: "Could not load your news posts." });

export const deleteNewsPost = (id) =>
  request(`/posts/${encodeURIComponent(id)}`, { method: "DELETE", fallback: "Could not delete this post." });

/* ---------- One news post ---------- */

export const createNewsPost = (body) =>
  request("/posts", { method: "POST", body, fallback: "Could not save the draft." });

export const updateNewsPost = (id, body) =>
  request(`/posts/${encodeURIComponent(id)}`, { method: "PUT", body, fallback: "Could not save the draft." });

export const fetchNewsPost = (id) =>
  request(`/posts/${encodeURIComponent(id)}`, { fallback: "Could not load this post." });

export const publishNewsPost = (id) =>
  request(`/posts/${encodeURIComponent(id)}/publish`, { method: "POST", fallback: "Could not publish the post." });

/** `date` YYYY-MM-DD and 24-hour `time` HH:mm, in the publication's time zone. */
export const scheduleNewsPost = (id, { date, time }) =>
  request(`/posts/${encodeURIComponent(id)}/schedule`, {
    method: "POST",
    body: { date, time },
    fallback: "Could not schedule the post.",
  });

export const unscheduleNewsPost = (id) =>
  request(`/posts/${encodeURIComponent(id)}/unschedule`, {
    method: "POST",
    fallback: "Could not move the post to drafts.",
  });

/** Checks a YouTube link: `{ videoId, canonicalUrl, title, thumbnailUrl, videoType, available }`. */
export const previewYoutubeVideo = (youtubeUrl) =>
  request(`${USER_API_BASE}/posts/youtube/preview`, {
    method: "POST",
    body: { youtubeUrl },
    fallback: "Could not check this YouTube link.",
  });

export const PUBLICATION_TYPE_LABELS = {
  BROADCASTING_CHANNEL: "Broadcasting Channel",
  RADIO_STATION: "Radio Station",
  NEWSPAPER: "Newspaper",
  MAGAZINE_PERIODICAL: "Magazine / Periodical",
  ONLINE_DIGITAL_NEWS_PUBLISHER: "Online / Digital News Publisher",
  NEWS_AGENCY_WIRE_SERVICE: "News Agency / Wire Service",
  PODCAST_AUDIO_NEWS_NETWORK: "Podcast / Audio News Network",
};

export const APPLICATION_STATUS_LABELS = {
  DRAFT: "Draft",
  UNDER_REVIEW: "Under Review",
  VERIFICATION_IN_PROGRESS: "Verification in Progress",
  ACTION_REQUIRED: "Action Required",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

/** 128000 -> "128K", 1250000 -> "1.3M" */
export function formatCompactNumber(value) {
  const n = Number(value) || 0;
  if (n < 1000) return String(n);
  const units = [
    [1e9, "B"],
    [1e6, "M"],
    [1e3, "K"],
  ];
  const [size, suffix] = units.find(([s]) => n >= s);
  const scaled = n / size;
  return `${scaled >= 100 ? Math.round(scaled) : Math.round(scaled * 10) / 10}${suffix}`;
}
