import Link from "next/link";

import { formatCompactNumber } from "@/utils/newsPublisher";

import { formatWhen } from "../activity-log/activityText";
import MIcon from "../ui/MIcon";
import PostStatusPill from "./PostStatusPill";

/** One markup for both sizes: table columns from xl up, a card below that. */
export const ROW_GRID = "xl:grid xl:grid-cols-[minmax(0,1fr)_104px_148px_104px_52px_164px] xl:gap-3 xl:items-center";

const EDITABLE = ["DRAFT", "SCHEDULED", "FAILED"];

export const titleOf = (post) => post.headline || "Untitled draft";
export const editHref = (post) => `/publisher/posts/new?draft=${encodeURIComponent(post.id)}`;

function dateOf(post) {
  if (post.status === "PUBLISHED") return ["Published", post.publishedAt];
  if (post.status === "SCHEDULED") return ["Scheduled for", post.scheduledAt];
  if (post.status === "FAILED") return ["Was due", post.scheduledAt];
  return ["Edited", post.updatedAt];
}

function Thumbnail({ post }) {
  const isVideo = post.format === "YOUTUBE";
  return (
    <span className="relative w-20 h-[52px] rounded-lg bg-[#F5F5F5] border border-[#E5E5E5] overflow-hidden shrink-0 flex items-center justify-center text-[#A3A3A3]">
      {post.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.thumbnailUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      ) : (
        <MIcon name={isVideo ? "smart_display" : "newspaper"} size={22} />
      )}
      {isVideo && post.thumbnailUrl ? (
        <span className="relative w-6 h-6 rounded-full bg-white/90 text-[#131313] flex items-center justify-center">
          <MIcon name="play_arrow" size={16} />
        </span>
      ) : null}
    </span>
  );
}

const buttonClass =
  "h-8 rounded-lg border border-[#E5E5E5] bg-white text-[#202020] hover:bg-[#F7F7F7] transition-colors shadow-sm inline-flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";

function IconButton({ icon, label, post, danger = false, busy = false, ...props }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={`${label}: ${titleOf(post)}`}
      className={`${buttonClass} w-8 ${danger ? "!text-[#BA1A1A] hover:!bg-[#FEF2F2]" : ""}`}
      {...props}
    >
      <MIcon name={busy ? "progress_activity" : icon} className={busy ? "animate-spin" : ""} />
    </button>
  );
}

/** One news post. `moving`: it is being moved to drafts right now. */
export default function PostRow({ post, timeZone, moving, onView, onReschedule, onMoveToDrafts, onDelete }) {
  const [dateLabel, date] = dateOf(post);
  const waiting = post.status === "SCHEDULED" || post.status === "FAILED";
  const format = post.format === "YOUTUBE" ? "YouTube" : "Article";
  return (
    <li className={`flex flex-col gap-3 p-4 hover:bg-[#FBF9F8] transition-colors ${ROW_GRID}`}>
      <div className="flex items-start gap-3 min-w-0">
        <Thumbnail post={post} />
        <div className="flex flex-col gap-0.5 min-w-0">
          <span
            className={`text-[14px] font-bold leading-snug break-words line-clamp-2 ${post.headline ? "text-[#131313]" : "text-[#777777] italic"}`}
          >
            {titleOf(post)}
          </span>
          <span className="text-[12px] text-[#777777] break-words">
            {[format, post.category?.name, post.series?.name].filter(Boolean).join(" · ")}
          </span>
          {post.status === "FAILED" ? (
            <span className="text-[12px] text-[#B91C1C] break-words">{post.failureReason || "It could not be published."}</span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 xl:contents">
        <div>
          <PostStatusPill status={post.status} removed={post.removed} />
        </div>
        <div className="text-[12px] text-[#525252] leading-snug">
          {date ? (
            <>
              <span className="text-[#777777] xl:block">{dateLabel} </span>
              <time dateTime={date}>{formatWhen(date, timeZone)}</time>
            </>
          ) : (
            "—"
          )}
        </div>
        <div className="text-[12px] text-[#525252] break-words min-w-0">
          {post.by ? (
            <>
              <span className="text-[#777777] xl:hidden">By </span>
              {post.by.name}
            </>
          ) : (
            <span className="hidden xl:inline text-[#A3A3A3]">—</span>
          )}
        </div>
        <div className="text-[12px] text-[#525252] xl:text-right">
          {post.views === null ? (
            <span className="hidden xl:inline text-[#A3A3A3]">—</span>
          ) : (
            <>
              {formatCompactNumber(post.views)}
              <span className="text-[#777777] xl:hidden"> {post.views === 1 ? "view" : "views"}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center xl:justify-end gap-1.5">
        {EDITABLE.includes(post.status) ? (
          <Link href={editHref(post)} aria-label={`Edit: ${titleOf(post)}`} className={`${buttonClass} px-3 text-xs font-medium`}>
            Edit
          </Link>
        ) : (
          <button type="button" onClick={onView} aria-label={`View: ${titleOf(post)}`} className={`${buttonClass} px-3 text-xs font-medium`}>
            View
          </button>
        )}
        {waiting ? (
          <>
            <IconButton icon="edit_calendar" label="Reschedule" post={post} onClick={onReschedule} disabled={moving} />
            <IconButton icon="undo" label="Move to drafts" post={post} onClick={onMoveToDrafts} disabled={moving} busy={moving} />
          </>
        ) : null}
        {post.canDelete ? (
          <IconButton icon="delete" label="Delete" post={post} danger onClick={onDelete} disabled={moving} />
        ) : null}
      </div>
    </li>
  );
}
