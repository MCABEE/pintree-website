import { formatDateLabel, formatTime12, zonedParts } from "../posts/newsPostForm";

export const formatCount = (value) => (Number(value) || 0).toLocaleString("en-US");

/** 258 → "4m 18s", 45 → "45s" */
export function formatDuration(seconds) {
  const total = Math.round(Number(seconds) || 0);
  return total < 60 ? `${total}s` : `${Math.floor(total / 60)}m ${total % 60}s`;
}

/** 9.8 → "+9.8% vs last month". Without an earlier number to compare with (null): "". */
export function formatChange(pct, comparedWith) {
  if (pct === null || pct === undefined) return "";
  return `${pct > 0 ? "+" : ""}${Math.round(pct * 10) / 10}% vs ${comparedWith}`;
}

/** "May 14, 2025 · 09:30 AM" on the publication's clock. */
export function formatDateTime(value, timeZone) {
  const { date, time } = zonedParts(new Date(value), timeZone);
  return `${formatDateLabel(date)} · ${formatTime12(time)}`;
}

const nextDay = (date) => {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
};

/** "Today, 9:00 AM", "Tomorrow, 9:00 AM" or "Mar 4, 2027, 9:00 AM" on the publication's clock. */
export function formatNext(value, timeZone, now = new Date()) {
  const { date, time } = zonedParts(new Date(value), timeZone);
  const today = zonedParts(now, timeZone).date;
  const day = date === today ? "Today" : date === nextDay(today) ? "Tomorrow" : formatDateLabel(date);
  return `${day}, ${formatTime12(time).replace(/^0/, "")}`;
}

/** "2026-05-01" → "May 01" */
export const formatChartDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "2-digit", timeZone: "UTC" });
