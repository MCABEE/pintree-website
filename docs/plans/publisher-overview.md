# Publisher Dashboard: Overview Page Plan

Scope: the Overview (Dashboard) screen at `/publisher`, as in the design. It covers the backend (pintree-user-server), the website (pintree-website), and what has to exist first. It builds on [news-publisher-dashboard.md](news-publisher-dashboard.md) and [publisher-website-phase1.md](publisher-website-phase1.md).

**Status:** the page is built on website branch `PW-19` (`src/components/publisher/overview/`), checked against a fake API only. Post counts and Recent Posts use `GET /v1/news-media/posts`. The analytics APIs in §3 (`/dashboard/summary`, `/dashboard/performance`, `/dashboard/popular`) are **not built**; until they are, the website shows "No data yet". `/dashboard/popular` returns `{ items }` with the same rows as `GET /posts`, plus `badge` and `avgReadSeconds`.

**Decided while building:** no Under Review banner (only approved accounts reach this page); Drafts says "Saved, not published"; Total Posts counts every post, as the design's "All time created" says.

---

## 1. What the design contains

| # | Section | Content |
|---|---|---|
| 1 | Page heading | "Overview", a subtitle, and a **Create News Post** button (top right) |
| 2 | Status banner | "Application Under Review" with "View Application Details" |
| 3 | Stat cards, row 1 | **Today's Posts** ("Published today"), **Scheduled Posts** ("Next: Tomorrow, 9:00 AM"), **Drafts** ("2 in review"), **Total Posts** ("All time created") |
| 4 | Stat cards, row 2 | **Total Monthly Reach** (+% vs last month), **Average Viewership per News** (+% vs last month), **Today's Reach** (+% vs yesterday) |
| 5 | Quick Actions | Create News Post (dark teal card), Create News Series, Manage Categories, each with an arrow |
| 6 | News Performance | Tabs Last 7 / 30 / 90 Days; totals for **Total Reach**, **Total Clicks**, **Engagement** (average read time "4m 18s", "+22s avg."); legend Reach / Clicks; a two-line area chart with a Y axis, dates on the X axis, and a hover tooltip |
| 7 | Recent Posts | 4 rows: thumbnail, title (2 lines, Malayalam or English), category, date and time ("Scheduled for …" when scheduled), views, average read time, status pill (Published / Scheduled / Draft), edit button; "View All Posts" |
| 8 | Popular Posts – This Month | 5 rows in the same layout with a badge (Trending, High Reach, Most Viewed, Most Clicked, Steady) and an open-link button; "Top Stories · Current Month"; "View More Popular Posts →" |

### 1.1 Points to settle with design

1. **The status banner conflicts with "only approved accounts can open the dashboard".** No one who sees the Overview is ever under review. Proposal: **drop the banner.** **[Decide]**
2. **"Drafts – 2 in review"** implies an editorial review step that doesn't exist. Proposal: show "Saved, not published" instead, until Page Roles adds a review flow. **[Decide]**
3. **"Total Posts – All time created"**: should drafts count? Proposal: published posts only, with the label "All time published". **[Decide]**
4. **Typo:** "Popular Post's" should be "Popular Posts".
5. **Tooltip:** in the design both dots are light blue; Reach should be dark teal (`#204654`).
6. The design's Y-axis labels (0 to 50k) and date ticks are fixed. They must be calculated from the data.
7. A Draft row shows no date or views. Proposal: show "Last edited <date>".

---

## 2. What has to exist first

**None of the Overview numbers can be computed today.** The user-server has no news post model yet (`NewsPost` and `NewsSeries` are planned in news-publisher-dashboard.md §3.1 but not built).

| Overview needs | Comes from | Phase |
|---|---|---|
| Post counts, Recent Posts | `NewsPost` (drafts, scheduled, published), composer APIs | **Phase 2** (composer) |
| "Next scheduled" | `NewsPost.scheduledAt` and the scheduler | **Phase 3** |
| Views, Reach | View tracking on the published feed `Post` | **Phase 4** |
| Clicks, Engagement (read time) | New tracking endpoints, which the **mobile app** must call | **Phase 4 and the app** |
| Popular badges | Daily stats | **Phase 4** |

**Important finding about reach data:** the existing `UserPostView` keeps **one row per user per post** (repeat views increment `timesViewed` on the same row). It can't say how many people viewed a post *on a given day*. Daily reach, "Today's Reach" and the 7/30/90-day chart therefore can't be rebuilt from it later. Daily counters must be recorded **at view time**, starting from the day posts go live (§3.3). Without that, the history is lost.

---

## 3. Backend: pintree-user-server

### 3.1 Data (in addition to the Phase 2 `NewsPost` model)

```prisma
/// Per-post, per-day counters in the publication time zone. Written at event time.
model NewsPostDailyStat {
  id          String   @id @default(cuid())
  newsPostId  String   @map("news_post_id")
  publisherUserId String @map("publisher_user_id")   // denormalised for dashboard queries
  date        DateTime @db.Date
  views       Int      @default(0)   // every view
  reach       Int      @default(0)   // first view of this post by this user on this date
  clicks      Int      @default(0)   // "Read full story" or redirect taps (de-duplicated per user per day)
  reads       Int      @default(0)   // read-time reports received
  readSeconds Int      @default(0) @map("read_seconds")

  newsPost NewsPost @relation(fields: [newsPostId], references: [id], onDelete: Cascade)

  @@unique([newsPostId, date])
  @@index([publisherUserId, date])
  @@map("news_post_daily_stats")
}

/// One row per user per post per day: the de-duplication key for reach and clicks.
model NewsPostDailyViewer {
  newsPostId String   @map("news_post_id")
  userId     String   @map("user_id")
  date       DateTime @db.Date
  clicked    Boolean  @default(false)

  @@id([newsPostId, userId, date])
  @@index([date])
  @@map("news_post_daily_viewers")
}
```

Old viewer rows can be deleted after 100 days (the 90-day chart plus the previous period), for example from the scheduler plugin.

### 3.2 Definitions

All dates are in the **publication time zone** (`NewsPublisherProfile.timeZone`, default Asia/Kolkata). The server computes "today" and month boundaries in that time zone.

| Card or metric | Definition |
|---|---|
| Today's Posts | `NewsPost` with status PUBLISHED and `publishedAt` today |
| Scheduled Posts | Count of SCHEDULED; "Next" = the earliest `scheduledAt`, sent as an ISO time (the website formats "Tomorrow, 9:00 AM") |
| Drafts | Count of DRAFT |
| Total Posts | Count of PUBLISHED (see §1.1 point 3) |
| Total Monthly Reach | Sum of daily `reach` for the last 30 days, versus the 30 days before |
| Average Viewership per News | Views in the last 30 days ÷ posts with at least one view in the period, versus the previous 30 days |
| Today's Reach | Today's `reach`, versus yesterday's |
| Performance totals | The sum over the range, versus the previous range of the same length; Engagement = `readSeconds / reads` and its change in seconds |
| Chart points | One point per day for 7 and 30 days, one per week for 90 days |
| Percentage change | `null` when the previous value is 0, shown as "New" rather than "+∞%" |

"Monthly" is read as **the last 30 days**, so the number doesn't drop to near zero on the 1st of each month. **[Decide]** if it should be the calendar month.

### 3.3 Recording events

- **Views and reach:** the existing `POST /v1/feed/posts/:postId/view` finds out whether the post is a news post (`NewsPost.postId`). If it is, in the same request:
  - insert a `NewsPostDailyViewer` row (`ON CONFLICT DO NOTHING`);
  - upsert the `NewsPostDailyStat` row: `views + 1`, and `reach + 1` only when the viewer row was new.
- **Clicks:** a new `POST /v1/news-media/posts/:postId/click`. It sets `clicked` on the viewer row and adds 1 to `clicks` only the first time per user per day.
- **Read time:** a new `POST /v1/news-media/posts/:postId/read-time` with `{ seconds }`, capped at 1800. It adds to `reads` and `readSeconds`.
- The **mobile app** must call click and read-time. Until it does, Clicks and Engagement stay at 0 and the website shows "No data yet".

### 3.4 Endpoints

Every endpoint is under `/v1/news-media`, for approved publishers only (the existing approval hook).

| Method and path | Response `data` |
|---|---|
| `GET /dashboard/summary` | `{ todayPosts, scheduled: { count, nextAt }, drafts, totalPosts, monthlyReach: { value, changePct }, avgViewsPerPost: { value, changePct }, todayReach: { value, changePct }, timeZone }` |
| `GET /dashboard/performance?range=7d\|30d\|90d` | `{ range, bucket: "day"\|"week", points: [{ date, reach, clicks }], totals: { reach, reachChangePct, clicks, clicksChangePct, avgReadSeconds, avgReadChangeSeconds } }` |
| `GET /posts?limit=4&sort=recent` | `items: [{ id, headline, thumbnailUrl, categoryName, status, publishedAt, scheduledAt, updatedAt, views, avgReadSeconds, publicUrl }]`. This is the Phase 2 list endpoint, reused |
| `GET /dashboard/popular?limit=5` | The same row shape plus `badge: TRENDING\|HIGH_REACH\|MOST_VIEWED\|MOST_CLICKED\|STEADY` |

**Popular ranking:** posts published this month (calendar month, as "This Month" suggests), ranked by views. Badges are given in this order, each to at most one post:
1. Trending = the highest growth in views, last 3 days versus the 3 days before (needs at least 20 views)
2. High Reach = the highest reach
3. Most Viewed = the most views
4. Most Clicked = the most clicks
5. The rest are Steady

**[Decide]** Confirm these rules with product.

### 3.5 Tests

- Unit tests:
  - the time-zone day boundaries (IST, and a daylight-saving zone);
  - percentage change with a zero base;
  - the 90-day weekly buckets;
  - the badge order.
- An integration test: two views by the same user on the same day count as reach 1 and views 2; the next day, reach is 1 again.

---

## 4. Website: pintree-website

### 4.1 Components (`src/components/publisher/overview/`)

| Component | Notes |
|---|---|
| `OverviewView.jsx` | Loads summary, performance (30d), recent and popular **in parallel**. Each section has its own loading, error and Retry, so one failure doesn't blank the page |
| `StatCard.jsx` | Large (row 1) and compact (row 2, value and change side by side). The change is green when positive, red when negative, "New" when null |
| `QuickActions.jsx` | Three cards as designed (the first is filled teal). Until Phase 2 the post and series cards show a "coming soon" toast |
| `PerformanceChart.jsx` | **Hand-drawn SVG, no chart library** (the site has none, and two lines don't justify one). Smooth lines with area fills, a calculated Y axis (rounded "nice" maximum, 5 ticks, labels like "12.5k"), and about 5 evenly spaced X labels. Hover and keyboard (arrow keys) move a guide line and a tooltip showing date, Reach and Clicks. A screen-reader table carries the same data |
| `PerformanceRangeTabs.jsx` | 7 / 30 / 90 days. Switching refetches only the performance data. A request-id guard ignores late responses |
| `PostRow.jsx` | Shared by Recent and Popular. Thumbnail 72×54 with a placeholder, a 2-line headline, the meta line, a status pill or badge, an edit or open button. Malayalam needs a font that has the glyphs; check Plus Jakarta Sans and fall back to `"Noto Sans Malayalam"` |
| `formatters.js` | `formatCount` (48,920), `formatCompactNumber` (exists), `formatDuration` ("4m 18s"), `formatChange` ("+9.8% vs last month"), `formatRelativeSchedule` ("Tomorrow, 9:00 AM" in the publication time zone, using `Intl.DateTimeFormat` with `timeZone`) |
| API client | Add `fetchDashboardSummary`, `fetchPerformance(range)`, `fetchRecentPosts`, `fetchPopularPosts` to `src/utils/newsPublisher.js` |

### 4.2 Empty states (a new publisher sees these first)

- **No posts at all:**
  - the stat cards show 0;
  - the chart area shows "Publish your first story to see reach and clicks" with a Create News Post button;
  - Recent and Popular show short empty messages.
- **Posts but no analytics yet** (for example, the app doesn't send clicks): the totals show 0 and Clicks or Engagement show "No data yet". No made-up numbers.

### 4.3 Links

| Element | Goes to |
|---|---|
| Create News Post (heading and quick action) | `/publisher/posts/new` |
| Create News Series | the composer's Create Series modal, or `/publisher/series` once that page exists |
| Manage Categories | `/publisher/categories` |
| Edit (post row) | `/publisher/posts/:id/edit` |
| View All Posts | `/publisher/posts` |
| Open (popular row) | the post's public URL, in a new tab |
| View More Popular Posts | `/publisher/analytics` (Coming soon for now) |

---

## 5. Delivery order

| Step | What | Depends on | Done when |
|---|---|---|---|
| 1 | **Overview layout with real empty states:** heading, quick actions, stat cards and sections, all showing their empty state | Nothing | A new approved publisher sees a complete, honest page |
| 2 | **Phase 2 composer** (posts and series), then wire Today's / Drafts / Total Posts and Recent Posts | The `NewsPost` model and posts APIs | Drafting and publishing a post changes the cards and the list |
| 3 | **Phase 3 scheduler**, then the Scheduled card with "Next" | The scheduler | A scheduled post shows as "Next: …" and moves to Published on time |
| 4 | **Phase 4 analytics:** daily stats tables, view hook, click and read-time endpoints, then the reach cards, the performance chart and Popular | Step 2; the mobile app for clicks and read time | The numbers match a manual SQL check on dev |

Step 1 can start now. Steps 2–4 follow the backend phases. Doing step 1 first means each backend phase only needs wiring on the website.

---

## 6. Open decisions

1. Drop the Under Review banner (only approved accounts can see the Overview).
2. Wording for Drafts ("2 in review" assumes a review step that doesn't exist).
3. Whether Total Posts counts published posts only.
4. Monthly = the last 30 days, or the calendar month.
5. The Popular badge rules (§3.4).
6. Whether the mobile app team can add the click and read-time calls (otherwise Clicks and Engagement stay empty).
