import Link from "next/link";

import { editHref, titleOf } from "../posts-list/PostRow";
import MIcon from "../ui/MIcon";
import SectionError from "./SectionError";
import { formatCount, formatDateTime, formatDuration } from "./overviewText";

const STATUS_PILLS = {
  PUBLISHED: ["Published", "bg-[#bdf19a] text-[#092100]"],
  PUBLISHING: ["Publishing", "bg-[#c2e8fa] text-[#001f29]"],
  SCHEDULED: ["Scheduled", "bg-[#c2e8fa] text-[#001f29]"],
  DRAFT: ["Draft", "bg-[#f5f3f3] text-[#4c4546]"],
  FAILED: ["Failed", "bg-[#ffdad6] text-[#93000a]"],
  REMOVED: ["Removed", "bg-[#FFF8E6] text-[#B45309]"],
};
const BADGES = {
  TRENDING: ["Trending", "trending_up", "bg-[#CAFFA6] text-[#204654]"],
  HIGH_REACH: ["High Reach", "group", "bg-[#A9E0F1] text-[#204654]"],
  MOST_VIEWED: ["Most Viewed", "visibility", "bg-[#EAE4FF] text-[#55418A]"],
  MOST_CLICKED: ["Most Clicked", "ads_click", "bg-[#FFE7D6] text-[#89532F]"],
  STEADY: ["Steady", "trending_flat", "bg-[#F2F2F2] text-[#525252]"],
};
const EDITABLE = ["DRAFT", "SCHEDULED", "FAILED"];
const iconButton =
  "w-8 h-8 rounded border border-[#cfc4c5] hover:border-[#1b1c1c] flex items-center justify-center text-[#4c4546] hover:text-[#1b1c1c] transition-colors cursor-pointer";

function dateText(post, timeZone) {
  const at = (value) => formatDateTime(value, timeZone);
  if (post.status === "PUBLISHED") return post.publishedAt && at(post.publishedAt);
  if (post.status === "SCHEDULED") return post.scheduledAt && `Scheduled for ${at(post.scheduledAt)}`;
  if (post.status === "FAILED") return post.scheduledAt && `Was due ${at(post.scheduledAt)}`;
  return `Edited ${at(post.updatedAt)}`;
}

function Pill({ post }) {
  const [label, icon, tone] = BADGES[post.badge] || [];
  if (label) {
    return (
      <span className={`px-2.5 py-1 rounded-full text-[12px] leading-4 font-medium inline-flex items-center gap-1.5 ${tone}`}>
        <MIcon name={icon} size={15} />
        {label}
      </span>
    );
  }
  const [status, statusTone] = STATUS_PILLS[post.removed ? "REMOVED" : post.status] || STATUS_PILLS.DRAFT;
  return <span className={`px-2.5 py-1 rounded-full text-[12px] leading-4 font-medium ${statusTone}`}>{status}</span>;
}

function PostItem({ post, timeZone, openIcon, onOpen }) {
  const meta = [
    post.category?.name,
    dateText(post, timeZone),
    typeof post.views === "number" && `${formatCount(post.views)} ${post.views === 1 ? "view" : "views"}`,
    post.avgReadSeconds > 0 && `${formatDuration(post.avgReadSeconds)} avg. read`,
  ].filter(Boolean);
  return (
    <li className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-4 min-w-0">
        <span className="w-[72px] h-[54px] rounded bg-[#f5f3f3] overflow-hidden shrink-0 flex items-center justify-center text-[#A3A3A3]">
          {post.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.thumbnailUrl} alt="" loading="lazy" className="w-full h-full object-cover" />
          ) : (
            <MIcon name={post.format === "YOUTUBE" ? "smart_display" : "newspaper"} size={22} />
          )}
        </span>
        <div className="flex flex-col gap-1 min-w-0">
          <span className="text-[15px] leading-[22px] font-semibold text-[#131313] line-clamp-2 break-words">{titleOf(post)}</span>
          <div className="flex flex-wrap items-center gap-x-2 text-[12px] leading-[18px] text-[#777777]">
            {meta.map((text, index) => (
              <span key={text} className="flex items-center gap-2">
                {index ? <span aria-hidden="true">•</span> : null}
                <span className={text.endsWith("avg. read") ? "text-[#3f6372]" : ""}>{text}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4 shrink-0">
        <Pill post={post} />
        {EDITABLE.includes(post.status) ? (
          <Link href={editHref(post)} aria-label={`Edit: ${titleOf(post)}`} title="Edit" className={iconButton}>
            <MIcon name="edit" size={16} />
          </Link>
        ) : (
          <button type="button" onClick={() => onOpen(post)} aria-label={`View: ${titleOf(post)}`} title="View" className={iconButton}>
            <MIcon name={openIcon} size={16} />
          </button>
        )}
      </div>
    </li>
  );
}

/** A card with a list of posts. `section` comes from useSection; `items` are its posts. */
export default function PostListCard({ id, title, aside, footer, section, items, emptyText, timeZone, openIcon, onOpen }) {
  return (
    <section aria-labelledby={id} className="w-full rounded-lg bg-white border border-[#cfc4c5] p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#cfc4c5]">
        <h2 id={id} className="text-[22px] leading-7 font-semibold text-[#131313] tracking-[-0.015em]">
          {title}
        </h2>
        {aside}
      </div>
      {section.status === "loading" ? (
        <div aria-busy="true" aria-label="Loading" className="h-40 rounded bg-[#F5F5F5] animate-pulse" />
      ) : null}
      {section.status === "error" ? <SectionError section={section} /> : null}
      {section.status === "ready" && !items?.length ? (
        <p className="py-8 text-center text-[14px] text-[#777777]">{emptyText}</p>
      ) : null}
      {items?.length ? (
        <>
          <ul className="flex flex-col divide-y divide-[#cfc4c5]">
            {items.map((post) => (
              <PostItem key={post.id} post={post} timeZone={timeZone} openIcon={openIcon} onOpen={onOpen} />
            ))}
          </ul>
          {footer}
        </>
      ) : null}
    </section>
  );
}
