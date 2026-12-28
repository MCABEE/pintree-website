import { MEMBER_ROLE_LABELS } from "@/utils/newsPublisher";

export const ACTIVITY_TYPES = [
  { value: "LOGINS", label: "Logins" },
  { value: "POSTS", label: "Posts" },
  { value: "SERIES", label: "Series" },
  { value: "CATEGORIES", label: "Categories" },
  { value: "MEDIA", label: "Images" },
  { value: "MEMBERS", label: "Members" },
];

const quoted = (text, noun) => (text ? `the ${noun} “${text}”` : `a ${noun}`);
const post = ({ headline }) => (headline ? `the post “${headline}”` : "a post without a headline");
const roleOf = (role) => MEMBER_ROLE_LABELS[role] || role;
const article = (role) => (role === "EDITOR" ? "an" : role === "ADMIN" ? "an" : "the");
const asRole = (role) => (role ? ` as ${article(role)} ${roleOf(role)}` : "");

/** Date and time in the publication's time zone, or in the given one. */
export const formatWhen = (value, timeZone) =>
  new Date(value).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
  });

function removedText(details, entry) {
  const name = details.name || "a member";
  if (entry.by && entry.entityId === entry.by.id) return "left this news account";
  if (details.status === "INVITED") return `cancelled the invitation of ${name}`;
  if (details.status === "DECLINED") return `cleared the declined invitation of ${name}`;
  return `removed ${name}`;
}

/** Each action: icon, and the sentence that follows the person's name. */
const ACTIONS = {
  LOGIN: ["login", () => "started using this account"],
  LOGIN_DECLINED: ["gpp_maybe", () => "reported a login code they didn’t ask for (“This wasn’t me”)"],
  POST_CREATED: ["post_add", (d) => `created ${post(d)}`],
  POST_UPDATED: ["edit", (d) => `edited ${post(d)}`],
  POST_SCHEDULED: [
    "schedule",
    (d, _entry, timeZone) =>
      `scheduled ${post(d)}${d.scheduledAt ? ` for ${formatWhen(d.scheduledAt, d.timeZone || timeZone)}` : ""}`,
  ],
  POST_UNSCHEDULED: ["event_busy", (d) => `moved ${post(d)} back to drafts`],
  POST_PUBLISHED: ["publish", (d) => (d.scheduled ? `had ${post(d)} published on schedule` : `published ${post(d)}`)],
  POST_DELETED: ["delete", (d) => `deleted ${post(d)}`],
  SERIES_CREATED: ["layers", (d) => `created ${quoted(d.name, "series")}`],
  SERIES_UPDATED: ["layers", (d) => `edited ${quoted(d.name, "series")}`],
  SERIES_DELETED: ["delete", (d) => `deleted ${quoted(d.name, "series")}`],
  MEDIA_UPLOADED: ["image", (d) => `uploaded ${d.name ? `the image “${d.name}”` : "an image"}`],
  MEDIA_DELETED: ["delete", (d) => `deleted ${d.name ? `the image “${d.name}”` : "an image"}`],
  CATEGORIES_UPDATED: ["folder", (d) => `turned ${quoted(d.name, "category")} ${d.isActive ? "on" : "off"}`],
  MEMBER_INVITED: ["person_add", (d) => `invited ${d.name || "someone"}${asRole(d.role)}`],
  MEMBER_JOINED: ["how_to_reg", (d) => `accepted the invitation and joined${asRole(d.role)}`],
  MEMBER_ROLE_CHANGED: [
    "manage_accounts",
    (d) => `changed ${d.name || "a member"} from ${roleOf(d.from)} to ${roleOf(d.to)}`,
  ],
  MEMBER_REMOVED: ["person_remove", removedText],
  OWNERSHIP_TRANSFERRED: ["admin_panel_settings", (d) => `transferred ownership to ${d.to || "another member"}`],
};

/** An action added on the server later still shows as a plain line. */
const UNKNOWN = ["history", () => "made a change"];

export function describe(entry, timeZone) {
  const [icon, text] = ACTIONS[entry.action] || UNKNOWN;
  return {
    icon,
    text: text(entry.details || {}, entry, timeZone),
    warning: entry.action === "LOGIN_DECLINED",
    device: entry.action === "LOGIN" ? entry.deviceName : null,
  };
}

/** Entries under "Today", "Yesterday" or the date, by the publication's calendar. */
export function groupByDay(entries, timeZone, now = new Date()) {
  const dayOf = (value) => new Date(value).toLocaleDateString("en-CA", { timeZone });
  const today = dayOf(now);
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const groups = [];
  entries.forEach((entry) => {
    const day = dayOf(entry.createdAt);
    if (groups.at(-1)?.day !== day) {
      const date = new Date(entry.createdAt).toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone,
      });
      groups.push({ day, label: day === today ? "Today" : day === yesterday ? "Yesterday" : date, entries: [] });
    }
    groups.at(-1).entries.push(entry);
  });
  return groups;
}
