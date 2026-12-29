"use client";

import Link from "next/link";
import { useCallback, useState } from "react";

import { fetchDashboardSummary, fetchNewsPosts, fetchPopularPosts } from "@/utils/newsPublisher";

import { usePublisher } from "../PublisherContext";
import { zonedParts } from "../posts/newsPostForm";
import PostDetailsModal from "../posts-list/PostDetailsModal";
import MIcon from "../ui/MIcon";
import { useToast } from "../ui/Toast";
import PerformanceCard from "./PerformanceCard";
import PostListCard from "./PostListCard";
import QuickActions from "./QuickActions";
import { ReachCard, StatCard } from "./StatCards";
import { formatNext } from "./overviewText";
import useSection from "./useSection";

const RECENT_POSTS = 4;
const MAX_PAGE = 50; // the most the server sends at once

/** The post counts, the last changed posts, the next scheduled post and the newest published posts. */
async function loadPosts() {
  const [recent, next, published] = await Promise.all([
    fetchNewsPosts({ status: "ALL", limit: RECENT_POSTS }),
    fetchNewsPosts({ status: "SCHEDULED", limit: 1 }),
    fetchNewsPosts({ status: "PUBLISHED", limit: MAX_PAGE }),
  ]);
  return { recent: recent.items, counts: recent.counts, nextAt: next.items[0]?.scheduledAt, published: published.items };
}

/** Posts published today on the publication's calendar; "50+" when there may be more than we asked for. */
function countToday(posts, timeZone) {
  const dayOf = (value) => zonedParts(new Date(value), timeZone).date;
  const today = dayOf(Date.now());
  const count = posts.filter((post) => post.publishedAt && dayOf(post.publishedAt) === today).length;
  return count === MAX_PAGE ? `${MAX_PAGE}+` : count;
}

/** The publisher's home page. */
export default function OverviewView() {
  const { me, reloadMe } = usePublisher();
  const { showToast } = useToast();
  const timeZone = me?.timeZone;
  const [viewing, setViewing] = useState(null);

  const posts = useSection(loadPosts);
  const summary = useSection(fetchDashboardSummary);
  const popular = useSection(fetchPopularPosts);
  const { data, reload: reloadPosts } = posts;

  /** For StatCard: undefined while loading, null after an error (Recent Posts shows why, with a retry). */
  const stat = (read) => {
    if (data) return read(data);
    return posts.status === "error" ? null : undefined;
  };

  const onViewError = useCallback(
    (error) => {
      if (error.status === 401) reloadMe();
      if (error.status !== 404) return false;
      setViewing(null);
      showToast("This post was already deleted.", "error");
      reloadPosts();
      return true;
    },
    [reloadMe, reloadPosts, showToast],
  );

  return (
    <div className="flex flex-col w-full gap-10">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[32px] sm:text-[38px] leading-[1.15] font-semibold text-[#131313] tracking-[-0.02em]">Overview</h1>
          <p className="text-[14px] leading-[22px] text-[#525252] max-w-2xl">
            Manage your publication, create news content and monitor your publishing activity from one place.
          </p>
        </div>
        <Link
          href="/publisher/posts/new"
          className="shrink-0 self-start sm:self-auto inline-flex items-center gap-2 h-11 px-5 rounded bg-[#204654] hover:bg-[#183642] text-white text-[14px] font-medium transition-colors"
        >
          <MIcon name="add" />
          Create News Post
        </Link>
      </div>

      <div className="flex flex-col gap-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
          <StatCard label="Today’s Posts" icon="newspaper" value={stat((d) => countToday(d.published, timeZone))} hint="Published today" />
          <StatCard
            label="Scheduled Posts"
            icon="schedule"
            value={stat((d) => d.counts.scheduled)}
            hint={data?.nextAt ? `Next: ${formatNext(data.nextAt, timeZone)}` : "Nothing scheduled"}
          />
          <StatCard label="Drafts" icon="edit_note" value={stat((d) => d.counts.drafts)} hint="Saved, not published" />
          <StatCard label="Total Posts" icon="library_books" value={stat((d) => d.counts.all)} hint="All time created" />
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <ReachCard label="Total Monthly Reach" icon="group" section={summary} name="monthlyReach" comparedWith="last month" />
          <ReachCard label="Average Viewership per News" icon="visibility" section={summary} name="avgViewsPerPost" comparedWith="last month" />
          <ReachCard label="Today’s Reach" icon="sensors" section={summary} name="todayReach" comparedWith="yesterday" />
        </div>
      </div>

      <QuickActions />
      <PerformanceCard />

      <PostListCard
        id="recent-posts-title"
        title="Recent Posts"
        section={posts}
        items={data?.recent}
        emptyText="No posts yet. Your newest posts and drafts will show here."
        timeZone={timeZone}
        openIcon="visibility"
        onOpen={setViewing}
        aside={
          <Link
            href="/publisher/posts"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#cfc4c5] bg-white hover:bg-[#f5f3f3] text-[#1b1c1c] text-[13px] font-medium transition-colors shadow-sm"
          >
            View All Posts
            <MIcon name="arrow_forward" size={16} />
          </Link>
        }
      />

      <PostListCard
        id="popular-posts-title"
        title="Popular Posts – This Month"
        section={popular}
        items={popular.data?.items}
        emptyText="Your most read posts of the month show here once readers’ activity is counted."
        timeZone={timeZone}
        openIcon="open_in_new"
        onOpen={setViewing}
        aside={
          <span className="px-2.5 py-0.5 rounded-full bg-[#f5f3f3] text-[#4c4546] text-[12px] leading-4 font-medium">
            Top Stories · Current Month
          </span>
        }
        footer={
          <Link
            href="/publisher/analytics"
            className="w-full h-[46px] flex items-center justify-center rounded border border-[#E5E5E5] bg-white hover:bg-[#F7F7F7] text-[14px] font-semibold text-[#204654] transition-colors"
          >
            View More Popular Posts →
          </Link>
        }
      />

      {viewing ? <PostDetailsModal post={viewing} me={me} onClose={() => setViewing(null)} onError={onViewError} /> : null}
    </div>
  );
}
