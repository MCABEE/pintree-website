# News Publisher Dashboard: Implementation Plan

Scope: the 10 design screens for the News & Media publisher dashboard (Overview, Create News Post with its modals, and News Categories with its modals). The plan covers what changes in **pintree-user-server** (backend), **pintree-admin-server** (Pintree's master data), and **pintree-website** (this repo), how each flow works end to end, and which APIs already exist versus which must be built.

Status: proposal. The decisions marked **[Decide]** need an answer before or during Phase 1.

---

## 1. What the designs contain

### 1.1 Shared dashboard shell (every screen)

| Area | Content | Data source |
|---|---|---|
| Top bar | Pintree logo, notifications bell, help, user menu (name, "Owner" role) | Logged-in user; role from Page Roles (later phase) |
| Publication header | Cover banner, logo, publication name, status badge ("Under Review"), follower count ("128K Followers"), publication type ("Online / Digital News Publisher"), language ("English") | Publication profile + application status + follower count |
| Header buttons | Get Verified, View Public Page | Links only in phase 1 |
| Sidebar | Overview: Dashboard. Publishing: Create News Post, News Posts, News Series, Scheduled Posts, Categories, Media Library. Insights: Analytics & Insights. Publication: Public Page, Contact Information, Organisation Information, Media Information. Access Management: Page Roles, Ownership. Account: Notifications, Activity Log, Settings | Static navigation |
| Toasts | Bottom-right success messages ("News series created successfully.", "Category activated successfully.", etc.) | Client-side |

Only Dashboard, Create News Post and Categories have designs. The other sidebar pages are out of scope here and should link to a "Coming soon" placeholder.

### 1.2 Overview (Dashboard)

- **Application Under Review banner** with "View Application Details". It says publishing access is enabled only after approval.
- **Stat cards, row 1:** Today's Posts (published today), Scheduled Posts (with "Next: Tomorrow, 9:00 AM"), Drafts ("2 in review"), Total Posts (all time).
- **Stat cards, row 2:** Total Monthly Reach (+% vs last month), Average Viewership per News (+% vs last month), Today's Reach (+% vs yesterday).
- **Quick Actions:** Create News Post, Create News Series, Manage Categories.
- **News Performance chart:** Reach and Clicks lines; range tabs Last 7 / 30 / 90 Days; totals for Reach, Clicks and Engagement (average read time, e.g. "4m 18s"), each with % vs previous period.
- **Recent Posts:** thumbnail, title (Malayalam and English shown), category, date/time, views, average read time, status pill (Published / Scheduled / Draft), edit button, "View All Posts".
- **Popular Posts – This Month:** same row layout with a badge (Trending, High Reach, Most Viewed, Most Clicked, Steady) and an open-link button; "View More Popular Posts".

### 1.3 Create News Post

| Section | Fields and rules |
|---|---|
| 01 Choose Post Format | Article News Post, or YouTube News Post (YouTube video plus a caption) |
| 02 Publishing Arrangement | Independent News Post, or News Series Post. For a series: "Select Existing Series" (required) with a search box, "Advanced Search" (opens **Find a News Series**) and "Create New Series" (opens **Create News Series**). The selected series shows as a removable chip |
| 03 News Content | Headline (required, 80 chars), Short Summary (required, 180 chars). "Where should readers access the full story?" (required): **Publish on Pintree** shows a Detailed Article rich-text editor (H2, P, bold, italic, bulleted list, numbered list, quote, link); **Redirect to Website** shows External Article URL (required) |
| 04 Featured Media / Asset Image | Drag-and-drop or browse; 16:9 recommended; JPG, PNG or WebP up to 5 MB. Image Caption (optional), Image Alt Text (required) |
| 05 Category & Keywords | News Category (required; only the publisher's **active** categories). Specialized Categories (optional, single choice, filtered by the chosen category). Keywords (optional, max 6, Enter or Add) |
| Footer actions | Save as Draft, Schedule Post, Publish |
| Right column | Live Mobile Feed Preview: publisher avatar and handle, "Just now", headline, summary, 16:9 image, category chip, specialized category chip, keyword hashtags, like/comment/share/views row |

**Modals:**
- **Create News Series:** Select Category (required) with the hint "Want to create a new category? Go to Manage Categories first"; Series Name (required); Keywords (optional, max 6, shows "2 of 6 remaining"). Buttons: Cancel, Create Series. On success it shows a toast and selects the new series.
- **Find a News Series:** a search box, then result cards showing series name, category, keywords, post count, and "Last post: 2 days ago". Each card has a Select button ("Selected" when chosen). Footer: "Showing 4 active news series", Close.
- **Schedule News Post:** Publication Date (future dates only) and Publication Time (12-hour). Time Zone is locked ("Set by publication account", e.g. "(GMT +05:30) India Standard Time (IST)"). A summary box reads "Scheduled Publication: May 24, 2026 at 09:30 AM (IST)". Buttons: Cancel, Schedule Post.
- **Post Scheduled Successfully!:** date, time, time zone and a "Scheduled" status pill, plus a note that the post publishes automatically. Button: Done.

### 1.4 News Categories

- **Info strip:** "Pintree maintains the master category library to ensure consistent news classification across publications." Publishers do **not** create categories; they only switch Pintree's master categories on or off for their publication.
- **Stat cards:** Total Categories (45, the master library), Specialized Categories (186, across all main categories), Active Categories (28, enabled for this publication), Inactive Categories (17).
- **Category Library table:** search ("Search categories or keywords"), filter tabs All (45) / Active (28) / Inactive (17), sort (Alphabetical A–Z). Columns: No., Category Name with code (e.g. CAT-010), Specialized Categories (first 3, then "+N more"), Status, and Actions (View Details, Activate or Deactivate). 10 rows per page with numbered pagination.
- **Activate Category? dialog:** explains that the category will be available in the composer. Buttons: Cancel, Activate Category.
- **Deactivate Category? dialog:** explains that the category will no longer be available for new posts, while past posts and analytics stay unchanged. Buttons: Cancel, Deactivate Category (red).
- **Category Details modal:** name, code, status, description, Specialized Categories, Alternative Search Terms, and Your Publication Usage (Your Published Posts, Category Status). Button: Close.

### 1.5 Inconsistencies between the design screens

1. Two versions of the Categories page exist. The older one has a "Supporting Keywords" column, a "Published Posts" column and a "Published Posts 284" card; the newer one (image 11) has "Specialized Categories" and a "Specialized Categories 186" card. This plan follows the **newer** version but still returns the per-category published-post count (the details modal needs it). **[Decide]** Confirm with design.
2. In image 11, Defence & Security shows status "Active" but its button says "Activate". The UI must derive the button from status.
3. "Drafts – 2 in review" implies an internal editorial review step that no other screen shows. **[Decide]** Drop it, or define who reviews drafts (this could connect to Page Roles later).
4. Mojibake such as "1â€“10" and "Â Published" and broken wraps such as "Publis h" are rendering artefacts in the mockups, not requirements.

---

## 2. What exists today

### 2.1 pintree-user-server (Fastify + Prisma + PostgreSQL, R2 storage, RabbitMQ)

| Existing piece | Where | Reuse for |
|---|---|---|
| News-media login and register: `POST /v1/auth/news-media/login`, `POST /v1/auth/news-media/register` | `src/routes/v1/auth/news-media` | Dashboard login. The response already includes `accountCategory` and `application.status` |
| Onboarding application: `GET /v1/accounts/news-media/active`, `GET /v1/accounts/news-media/:id`, step and document endpoints | `src/routes/v1/accounts/news-media` | Under Review banner and "View Application Details" |
| `NewsMediaApplication` model (publication name, type, language, address, status, etc.) | `prisma/schema.prisma` | Publication header data |
| `User` with `accountCategory = NEWS_PUBLISHING_BROADCASTING`, `handleId`, `profileImageUrl`; `Follow` model | `prisma/schema.prisma` | Publisher identity, logo, @handle, follower count |
| Social posts: `Post` (types PHOTO, ALBUM, VIDEO, YOUTUBE; `headline`, `content`, counters, `publishedAt`), `PostMedia`, likes, comments, reports, saved posts | `src/routes/v1/posts` | Published news appears in the existing feed, with likes, comments and views for free |
| `POST /v1/posts/youtube/preview` | `src/routes/v1/posts` | YouTube News Post: validate the URL and fetch title and thumbnail |
| Feed view tracking: `POST /v1/feed/posts/:postId/view` and `UserPostView` | `src/routes/v1/feed` | Raw data for Reach and Views |
| R2 media storage (`IMediaStorage`, `R2MediaStorageAdapter`), `sharp` | `src/infrastructure/adapters` | Featured image upload and resizing |
| Interval plugin pattern (`chat-orphan-cleanup.ts` uses `setInterval`) | `src/plugins` | Template for the scheduled-post publisher |
| Locations and languages: `GET /v1/locations/*` | `src/routes/v1/locations` | The "English" language label |

**Not present:** publisher categories, specialized categories, news series, news-post fields (summary, external URL, alt text, category, keywords, schedule), a publication time zone, a cover image, click or read-time tracking, analytics aggregates, and any job scheduler. `NewsArticle` / `NewsCategory` in the schema belong to **Pintree's own Newsroom** (company news) and must not be reused for publisher posts.

### 2.2 pintree-admin-server

Same Prisma schema (synced through `schema:sync`). It already has `admin/media-accounts` (`GET /counts`, `GET /`, `GET /:id`, `PATCH /:id/review` to approve or reject applications) and admin CRUD for interest categories and organisations. It has **no** news category management yet.

### 2.3 pintree-website (this repo)

Next.js 16 / React 19; dependencies are only `framer-motion` and `react-icons`. It has the onboarding wizard (`src/components/onboarding`, `src/utils/newsMediaOnboarding.js` with the `getValidSessionToken` / `fetch` pattern), plus `CustomDropdown` (now searchable), `Icon`, `Pagination`. It has **no** dashboard routes, no chart library, and no rich-text editor.

---

## 3. Backend changes: pintree-user-server

### 3.1 Data model (new Prisma models)

Add to `prisma/schema.prisma`, then run `schema:sync` so the admin server gets the same models.

```prisma
// ---------- Master category library (owned by Pintree, edited in admin-server) ----------
// NewsMasterCategory, NewsSpecializedCategory and NewsCategorySearchTerm are defined in
// admin-news-categories.md §3.1 (search terms are a separate table so admins can search them).

// ---------- Per-publisher activation ----------
model PublisherNewsCategory {
  id              String    @id @default(cuid())
  publisherUserId String    @map("publisher_user_id")
  categoryId      String    @map("category_id")
  isActive        Boolean   @default(true) @map("is_active")
  activatedAt     DateTime? @map("activated_at")
  deactivatedAt   DateTime? @map("deactivated_at")
  createdAt       DateTime  @default(now()) @map("created_at")
  updatedAt       DateTime  @updatedAt @map("updated_at")

  publisher User               @relation("PublisherNewsCategories", fields: [publisherUserId], references: [userCredentialId], onDelete: Cascade)
  category  NewsMasterCategory @relation(fields: [categoryId], references: [id])

  @@unique([publisherUserId, categoryId])
  @@index([publisherUserId, isActive])
  @@map("publisher_news_categories")
}

// ---------- Series ----------
enum NewsSeriesStatus {
  ACTIVE
  ARCHIVED
}

model NewsSeries {
  id              String           @id @default(cuid())
  publisherUserId String           @map("publisher_user_id")
  categoryId      String           @map("category_id")
  name            String           @db.VarChar(120)
  keywords        String[]         @default([])           // max 6, enforced in DTO
  status          NewsSeriesStatus @default(ACTIVE)
  postsCount      Int              @default(0) @map("posts_count")   // published posts only
  lastPostAt      DateTime?        @map("last_post_at")
  createdAt       DateTime         @default(now()) @map("created_at")
  updatedAt       DateTime         @updatedAt @map("updated_at")
  deletedAt       DateTime?        @map("deleted_at")

  publisher User               @relation("PublisherNewsSeries", fields: [publisherUserId], references: [userCredentialId], onDelete: Cascade)
  category  NewsMasterCategory @relation(fields: [categoryId], references: [id])
  newsPosts NewsPost[]

  @@unique([publisherUserId, name])
  @@index([publisherUserId, status])
  @@map("news_series")
}

// ---------- News post (draft / scheduled / published) ----------
enum NewsPostFormat      { ARTICLE YOUTUBE }
enum NewsPostArrangement { INDEPENDENT SERIES }
enum NewsReadMode        { PINTREE EXTERNAL }
enum NewsPostStatus      { DRAFT SCHEDULED PUBLISHING PUBLISHED FAILED }

model NewsPost {
  id                    String              @id @default(cuid())
  publisherUserId       String              @map("publisher_user_id")
  postId                String?             @unique @map("post_id") // set when published → links to feed Post
  format                NewsPostFormat
  arrangement           NewsPostArrangement @default(INDEPENDENT)
  seriesId              String?             @map("series_id")

  headline              String?             @db.VarChar(80)
  summary               String?             @db.VarChar(180)
  readMode              NewsReadMode?       @map("read_mode")
  externalUrl           String?             @map("external_url") @db.VarChar(1000)
  bodyJson              Json?               @map("body_json")   // rich-text document (editor JSON)
  bodyHtml              String?             @map("body_html") @db.Text // sanitised render for mobile/web

  youtubeUrl            String?             @map("youtube_url") @db.VarChar(500)
  youtubeVideoId        String?             @map("youtube_video_id")
  youtubeTitle          String?             @map("youtube_title")
  youtubeThumbnailUrl   String?             @map("youtube_thumbnail_url")

  featuredImageUrl      String?             @map("featured_image_url")
  featuredImageKey      String?             @map("featured_image_key")
  featuredImageWidth    Int?                @map("featured_image_width")
  featuredImageHeight   Int?                @map("featured_image_height")
  imageCaption          String?             @map("image_caption") @db.VarChar(200)
  imageAltText          String?             @map("image_alt_text") @db.VarChar(250)

  categoryId            String?             @map("category_id")
  specializedCategoryId String?             @map("specialized_category_id")
  keywords              String[]            @default([])

  status                NewsPostStatus      @default(DRAFT)
  scheduledAt           DateTime?           @map("scheduled_at")   // UTC
  scheduledTimeZone     String?             @map("scheduled_time_zone") // IANA, copied from publication
  publishedAt           DateTime?           @map("published_at")
  failureReason         String?             @map("failure_reason") @db.Text

  // analytics counters (denormalised; detailed data in NewsPostDailyStat)
  clicksCount           Int                 @default(0) @map("clicks_count")
  readsCount            Int                 @default(0) @map("reads_count")
  totalReadSeconds      Int                 @default(0) @map("total_read_seconds")

  createdAt             DateTime            @default(now()) @map("created_at")
  updatedAt             DateTime            @updatedAt @map("updated_at")
  deletedAt             DateTime?           @map("deleted_at")

  publisher           User                     @relation("PublisherNewsPosts", fields: [publisherUserId], references: [userCredentialId], onDelete: Cascade)
  post                Post?                    @relation("NewsPostFeedPost", fields: [postId], references: [id])
  series              NewsSeries?              @relation(fields: [seriesId], references: [id])
  category            NewsMasterCategory?      @relation(fields: [categoryId], references: [id])
  specializedCategory NewsSpecializedCategory? @relation(fields: [specializedCategoryId], references: [id])
  dailyStats          NewsPostDailyStat[]

  @@index([publisherUserId, status])
  @@index([status, scheduledAt])          // scheduler query
  @@index([publisherUserId, publishedAt])
  @@index([categoryId])
  @@index([seriesId])
  @@map("news_posts")
}

// ---------- Analytics ----------
model NewsPostDailyStat {
  id          String   @id @default(cuid())
  newsPostId  String   @map("news_post_id")
  date        DateTime @db.Date            // in publication time zone
  views       Int      @default(0)
  reach       Int      @default(0)         // unique viewers
  clicks      Int      @default(0)
  readSeconds Int      @default(0) @map("read_seconds")
  reads       Int      @default(0)

  newsPost NewsPost @relation(fields: [newsPostId], references: [id], onDelete: Cascade)

  @@unique([newsPostId, date])
  @@index([date])
  @@map("news_post_daily_stats")
}
```

**Changes to existing models:**
- `PostType`: add `NEWS_ARTICLE`. YouTube news posts keep `YOUTUBE`.
- `Post`: add the back-relation `newsPost NewsPost? @relation("NewsPostFeedPost")`. No new columns.
- `User`: add the back-relations listed above, plus `coverImageUrl` / `coverImageKey` for the header banner, **unless** a cover image already exists elsewhere. **[Decide]**
- Publication time zone: add `timeZone String @default("Asia/Kolkata")` (IANA name), either on `User` for news accounts or on a new `NewsPublisherProfile` model. Default it from the application's `countryId` when the account is approved. **[Decide]** Where publication-level settings should live. A small `NewsPublisherProfile` (userId, timeZone, coverImage, verifiedAt) keeps `User` clean and is recommended.

**Key design choice: drafts and scheduled posts live only in `NewsPost`.** A `Post` row is created only at the moment of publishing, and its id is stored in `NewsPost.postId`. Existing feed queries do not filter on `publishedAt`, so creating `Post` rows for drafts would leak them into the feed. This approach needs **no changes to the feed**, and likes, comments, views and reports keep working on the published `Post`.

### 3.2 Access rules

New preHandler `requireNewsPublisher`, applied to all new routes:
1. The user is authenticated (`fastify.authenticate`).
2. `user.accountCategory === NEWS_PUBLISHING_BROADCASTING`, otherwise 403.
3. **Publish and schedule only:** the user's latest `NewsMediaApplication.status === APPROVED`. Otherwise return 403 with code `PUBLISHER_NOT_APPROVED`. The banner says "Publishing access will be enabled once your account is approved".

**[Decide]** Whether drafts, series and category activation are allowed while the application is Under Review. This plan allows them, so publishers can prepare content, and blocks only Publish and Schedule.

### 3.3 Scheduled publishing

There's no job scheduler yet. Add `src/plugins/news-post-scheduler.ts`, following the `chat-orphan-cleanup.ts` interval pattern:
- Every 60 seconds, claim due posts in one transaction. `FOR UPDATE SKIP LOCKED` keeps it safe when several server instances run:
  `UPDATE news_posts SET status='PUBLISHING' WHERE id IN (SELECT id FROM news_posts WHERE status='SCHEDULED' AND scheduled_at <= now() AND deleted_at IS NULL ORDER BY scheduled_at LIMIT 50 FOR UPDATE SKIP LOCKED) RETURNING id`
- For each claimed post, run the same `publishNewsPost()` service used by the Publish button. On error, set `FAILED` with `failureReason` and notify the publisher.
- On startup, reset any rows stuck in `PUBLISHING` for more than 10 minutes back to `SCHEDULED`.
- Alternative: a RabbitMQ delayed message (RabbitMQ is already used). This needs the delayed-message exchange plugin on the broker, so polling is simpler and enough at this scale.

### 3.4 Publishing (`publishNewsPost`)

All steps run in one transaction:
1. Re-validate the post with the full publish rules (§3.6). The category must still be active for this publisher, and the series must still be active.
2. Create the `Post`: `postType = NEWS_ARTICLE` (or `YOUTUBE`), `headline`, `content = summary`, YouTube fields, `publishedAt = now()`, with privacy `EVERYONE`. For an article, create a `PostMedia` row from the featured image.
3. Set `NewsPost.postId`, `status = PUBLISHED` and `publishedAt`.
4. If the post is in a series, increment `NewsSeries.postsCount` and set `lastPostAt`.
5. After commit, fan out to the feed and send follower notifications through the existing post-created path (RabbitMQ / notifications). Reuse whatever `POST /v1/posts` triggers today.

### 3.5 Analytics

| Metric (as shown in the design) | Definition | Source |
|---|---|---|
| Today's Posts | `NewsPost` with `status=PUBLISHED` and `publishedAt` today (publication time zone) | Count query |
| Scheduled Posts and "Next" | `status=SCHEDULED`, count plus `min(scheduledAt)` | Count query |
| Drafts | `status=DRAFT` | Count query |
| Total Posts | `status=PUBLISHED` | Count query |
| Reach | Unique users who viewed the post (existing `UserPostView` on the linked `postId`) | Aggregated nightly and hourly into `NewsPostDailyStat.reach` |
| Views | `Post.viewsCount` / daily views | Same |
| Clicks | Taps on "Read full story" (external redirect or opening the in-app article) | **New** tracking endpoint (mobile app) |
| Engagement (average read time) | `totalReadSeconds / reads` | **New** read-time endpoint (mobile app) |
| Average Viewership per News | Views in the period ÷ posts published in the period | Derived |
| % changes | Current period vs the previous period of equal length | Derived |
| Popular post badges | Rank this month's posts by views, reach, clicks and growth rate. Badges: Trending = highest 3-day growth; High Reach = top reach; Most Viewed = top views; Most Clicked = top clicks; otherwise Steady | Derived. **[Decide]** Confirm the rules with product |

Aggregation: an interval plugin (or the same scheduler plugin) upserts `NewsPostDailyStat` every 15 minutes for today and once at night for yesterday. Dashboard queries read only the aggregates.

### 3.6 Validation rules (server-side, Zod DTOs)

- `headline` 1–80 chars; `summary` 1–180 chars.
- `format=ARTICLE`: `readMode` required. `PINTREE` requires a non-empty `bodyJson`, which the server sanitises into `bodyHtml` with an allow-list of h2, p, strong, em, ul, ol, li, blockquote, a[href]. `EXTERNAL` requires `externalUrl` (http or https, max 1000).
- `format=YOUTUBE`: `youtubeUrl` is required and validated through the existing YouTube preview service.
- Featured image (article): JPG, PNG or WebP, ≤ 5 MB. `imageAltText` is required when an image is present; `imageCaption` is optional, max 200. **[Decide]** Whether the featured image is mandatory for articles. The design marks only Alt Text as required.
- `categoryId` is required, and the master category must be active globally **and** for this publisher. `specializedCategoryId` is optional and must belong to `categoryId`.
- `keywords`: max 6, each 1–40 chars, trimmed, de-duplicated case-insensitively. The same rules apply to series keywords.
- `arrangement=SERIES` requires a `seriesId` owned by this publisher with `status=ACTIVE`.
- Schedule: `scheduledAt` must be at least 5 minutes in the future and at most 1 year ahead. Convert to UTC from (date, time, publication time zone).
- Drafts skip the "required" checks (only length and format limits apply). The full rules apply on Publish and Schedule.

---

## 4. API list

Base URL: `NEXT_PUBLIC_USER_API_URL` (`https://dev.user.pintree.co/v1`). All new routes sit under **`/v1/news-media/`** and use the standard `ResponseHandler` envelope `{ status, code, message, data }`.

### 4.1 Existing APIs to reuse (no backend work)

| API | Used by |
|---|---|
| `POST /v1/auth/news-media/login` | Dashboard login. On success, redirect to `/publisher` |
| `POST /v1/auth/refresh-token` (existing web refresh) | Session handling (already wrapped in `getValidSessionToken`) |
| `GET /v1/accounts/news-media/active` | Under Review banner (status, referenceId) |
| `GET /v1/accounts/news-media/:id` | "View Application Details" |
| `POST /v1/posts/youtube/preview` | YouTube News Post: URL validation, title and thumbnail for the preview |
| `GET /v1/locations/languages` | Language label in the header (if the profile endpoint returns only an id) |
| `POST /v1/feed/posts/:postId/view` | Mobile app view tracking; it already exists and is the source for Reach |
| `PATCH /v1/admin/media-accounts/:id/review` (admin-server) | Approval. On `APPROVED`, also create the publisher profile/time zone and activate the default categories (§5) |

### 4.2 New user-server APIs

**Publisher profile and dashboard**

| Method and path | Purpose | Response highlights |
|---|---|---|
| `GET /v1/news-media/me` | Header data | `publicationName, handle, logoUrl, coverUrl, followersCount, publicationType, languageName, applicationStatus, applicationId, isVerified, timeZone, timeZoneLabel, canPublish` |
| `GET /v1/news-media/dashboard/summary` | Two rows of stat cards | `todayPosts, scheduled{count,nextAt}, drafts{count}, totalPosts, monthlyReach{value,changePct}, avgViewsPerPost{value,changePct}, todayReach{value,changePct}` |
| `GET /v1/news-media/dashboard/performance?range=7d\|30d\|90d` | Chart and totals | `points[{date,reach,clicks}], totals{reach,reachChangePct,clicks,clicksChangePct,avgReadSeconds,avgReadChangeSeconds}` |
| `GET /v1/news-media/dashboard/popular?period=month&limit=5` | Popular Posts – This Month | Post rows plus `badge` |

**News posts**

| Method and path | Purpose |
|---|---|
| `GET /v1/news-media/posts?status=&search=&seriesId=&categoryId=&sort=recent&page=&limit=` | Recent Posts (limit=4) and later the News Posts and Scheduled Posts pages. Row: `id, headline, thumbnailUrl, categoryName, status, publishedAt\|scheduledAt, views, avgReadSeconds, publicUrl` |
| `POST /v1/news-media/posts` | Create a draft (any subset of fields). Returns `id` |
| `GET /v1/news-media/posts/:id` | Load into the composer for editing |
| `PUT /v1/news-media/posts/:id` | Update a draft or scheduled post. On a published post, it also updates the linked `Post` |
| `POST /v1/news-media/posts/:id/publish` | Publish now (requires approval) |
| `POST /v1/news-media/posts/:id/schedule` | Body `{ date: "2026-05-24", time: "09:30" }`. Returns `{ scheduledAt, timeZone, timeZoneLabel, status:"SCHEDULED" }` for the success modal |
| `POST /v1/news-media/posts/:id/unschedule` | Back to draft |
| `DELETE /v1/news-media/posts/:id` | Soft delete (also soft-deletes the linked `Post`) |
| `POST /v1/news-media/media/images` (multipart) | Featured image upload to R2: checks type and size, resizes with sharp. Returns `{ key, url, width, height }` |

The composer can send everything in one call (`POST /posts` with `action: "draft"|"publish"|"schedule"`), but separate endpoints keep the permission checks and the errors simpler. Recommendation: **Save as Draft** calls `POST` or `PUT`, then **Publish** or **Schedule** calls the action endpoint on the same id.

**Series**

| Method and path | Purpose |
|---|---|
| `GET /v1/news-media/series?search=&categoryId=&status=ACTIVE&page=&limit=` | Inline search and the Find a News Series modal. Row: `id, name, category{id,name}, keywords[], postsCount, lastPostAt` plus `total` ("Showing 4 active news series") |
| `POST /v1/news-media/series` | `{ categoryId, name, keywords[] }`. The category must be active for this publisher. Returns 409 on a duplicate name |
| `GET /v1/news-media/series/:id`, `PATCH /v1/news-media/series/:id`, `POST /v1/news-media/series/:id/archive` | For the News Series page (later phase; build now if cheap) |

**Categories**

| Method and path | Purpose |
|---|---|
| `GET /v1/news-media/categories/summary` | `{ total, specializedTotal, active, inactive }` for the stat cards and filter-tab counts |
| `GET /v1/news-media/categories?search=&status=all\|active\|inactive&sort=name_asc\|name_desc&page=&limit=10` | Library table. Search matches name, code, search terms and specialized names. Row: `id, code, name, specialized[{id,name}] (first 3), specializedCount, status, myPublishedPosts` |
| `GET /v1/news-media/categories/:id` | Details modal: description, all specialized categories, search terms, `myPublishedPosts`, status |
| `POST /v1/news-media/categories/:id/activate` | Upsert `PublisherNewsCategory` with `isActive=true` |
| `POST /v1/news-media/categories/:id/deactivate` | Set `isActive=false`. Existing posts and series are untouched; the category just disappears from the composer and from "Create Series" |
| `GET /v1/news-media/categories/active?include=specialized` | Composer and Create Series dropdowns: only this publisher's active categories, each with its specialized list |

**Tracking (called by the mobile app; the website only needs them for analytics)**

| Method and path | Purpose |
|---|---|
| `POST /v1/news-media/posts/:postId/click` | "Read full story" / redirect tap. Increments clicks; de-duplicate per user per post per day |
| `POST /v1/news-media/posts/:postId/read-time` | `{ seconds }` on article close, capped at 30 minutes |

### 4.3 New admin-server APIs (master library)

Pintree's admins create the categories; publishers never do. The full plan is in [admin-news-categories.md](admin-news-categories.md): models, admin-server endpoints (`GET/POST /v1/admin/news-categories`, `GET/PUT /:id`, `PATCH /:id/status`) and the OPS admin panel page in `coupler-admin-2.0`.

Publisher-side queries must hide categories that Pintree has disabled (`isActive = false`) or deleted (`deletedAt` set), and specialized categories that have been removed (`deletedAt` set).

---

## 5. How each flow works end to end

1. **Login → dashboard.** `POST /auth/news-media/login`, then the website stores the token as onboarding does today and routes to `/publisher`. The layout calls `GET /news-media/me`; if `accountCategory` is not news, it redirects to `/`. `canPublish=false` shows the Under Review banner and disables the Publish and Schedule buttons, with a tooltip.
2. **Approval (admin).** `PATCH /admin/media-accounts/:id/review` with APPROVED also: creates the publisher profile (time zone from country), sets `isVerified`, and activates a default set of categories. **[Decide]** None, all, or a recommended set based on publication type. After that, the next `/me` call returns `canPublish=true`.
3. **Categories.** The publisher opens Categories, which calls `summary` and the paged list. Activate or Deactivate opens a confirmation dialog, then calls `POST …/activate|deactivate`; on success it refetches the row and the summary and shows a toast. View Details calls `GET /categories/:id`.
4. **Create a series.** In the composer, choose News Series Post, then Create New Series. The modal loads `categories/active`; `POST /series` then closes the modal, shows a toast, and selects the new series. Find a Series calls `GET /series?search=` with a 300 ms debounce.
5. **Compose.** The composer loads `categories/active?include=specialized`. Choosing an image calls `POST /media/images` straight away and keeps the returned `key`. Every field updates the live mobile preview on the client side. Save as Draft calls `POST /posts` the first time and `PUT /posts/:id` after that, then shows a toast. **[Decide]** Whether to autosave every 30 seconds.
6. **Publish now.** Save (POST or PUT), then `POST /posts/:id/publish`. The server validates and creates the feed `Post`. The website shows a toast and routes to the News Posts page (or Overview until that page exists).
7. **Schedule.** Save, then open the Schedule modal. Date must be today or later, time uses a 12-hour picker, and the time zone label comes from `/me`. `POST /posts/:id/schedule` returns `scheduledAt` and the label; the success modal shows them, and Done goes to Overview. The scheduler plugin publishes the post at that time.
8. **Overview.** Load these in parallel: `/me`, `/dashboard/summary`, `/dashboard/performance?range=30d`, `/posts?limit=4&sort=recent`, `/dashboard/popular`. Range tabs refetch only `performance`. Edit buttons open the composer at `/publisher/posts/:id/edit`.

---

## 6. Frontend changes: pintree-website

Read the Next 16 docs in `node_modules/next/dist/docs/` before building routes and layouts (AGENTS.md: APIs differ from earlier versions).

### 6.1 Routes (App Router)

```
src/app/publisher/
  layout.js                 → auth guard + DashboardShell (top bar, publication header, sidebar)
  page.js                   → Overview
  posts/new/page.js         → Create News Post
  posts/[id]/edit/page.js   → same composer, loaded with GET /posts/:id
  categories/page.js        → News Categories
  [...rest]/page.js         → "Coming soon" for sidebar items without designs
```

**[Decide]** The route prefix: `/publisher`, `/dashboard` or `/news-media/dashboard`.

### 6.2 API client

New `src/utils/newsPublisher.js`, following the `newsMediaOnboarding.js` pattern (`getValidSessionToken`, `USER_API_BASE`, consistent error objects), with one function per endpoint in §4.2. Optionally add a small `useApi` hook for loading and error state; avoid adding a data library unless the team wants one.

### 6.3 Components (`src/components/publisher/`)

| Component | Notes |
|---|---|
| `DashboardShell`, `PublicationHeader`, `Sidebar` | Sidebar active state from `usePathname` |
| `StatusBanner` | Under Review / Action Required / Rejected variants |
| `StatCard` | Value, label, sub-text, delta (green or red) |
| `PerformanceChart` | Two-line area chart with range tabs. No chart library is installed: either hand-roll an SVG (small, enough for two lines) or add `recharts`. **[Decide]** |
| `PostRow` | Shared by Recent and Popular lists; supports Malayalam text (check the font has Malayalam glyphs; fall back to Noto Sans Malayalam) |
| `Modal`, `ConfirmDialog`, `Toast` + `ToastProvider` | Shared. Toasts live in the layout |
| Composer pieces: `FormatPicker`, `ArrangementPicker`, `SeriesPicker` (inline search + chips), `CreateSeriesModal`, `FindSeriesModal`, `CharCounterInput`, `RichTextEditor`, `ImageDropzone`, `KeywordInput` (max 6, Enter or Add, removable chips), `SpecializedChips`, `ScheduleModal`, `ScheduleSuccessModal`, `MobileFeedPreview` | `RichTextEditor`: add **TipTap** (`@tiptap/react` + StarterKit + Link), storing JSON and letting the server sanitise. **[Decide]** The editor library |
| Categories: `CategoryStats`, `CategoryTable` (search with 300 ms debounce, tabs, sort, existing `Pagination`), `CategoryDetailsModal` | Reuse `CustomDropdown` (searchable) for category selects in the composer and the series modal |

### 6.4 Other website changes

- `src/app/login/page.js`: when the login response has `accountCategory=NEWS_PUBLISHING_BROADCASTING`, redirect to `/publisher` instead of `/`.
- Onboarding Step 5 (register credentials): on success, route to `/publisher` (the Under Review state).
- `Icon.jsx`: add the icons the designs use (dashboard, article, layers/series, schedule, folder, image library, analytics, public, contact, apartment, broadcast, group, shield, notifications, history, settings, upload, bold, italic, lists, quote, link, add, trending, visibility, touch).

---

## 7. Delivery phases

| Phase | Backend (user-server) | Admin-server | Website | Done when |
|---|---|---|---|---|
| **1. Foundations** | Prisma models and migration; `requireNewsPublisher`; `GET /me`; categories APIs | Category CRUD and seed of the 45/186 library; approval hook | Routes, shell, auth guard, login redirect, API client, Toast/Modal | A publisher logs in, sees the header, and can activate and deactivate categories |
| **2. Composer** | Image upload; posts CRUD; publish; series APIs; YouTube reuse | — | Create News Post with all sections, the series modals, live preview, draft and publish | A post can be drafted and published, and it appears in the mobile feed |
| **3. Scheduling** | Schedule and unschedule; scheduler plugin; failure notifications | — | Schedule and success modals | A post scheduled 5 minutes ahead publishes on time; two server instances don't publish it twice |
| **4. Overview and analytics** | Click and read-time tracking; daily aggregation; summary, performance and popular endpoints | — | Overview page and chart | The numbers match a manual SQL check on the dev database |
| **5. Remaining sidebar pages** | Reuse the list endpoints | — | News Posts, News Series, Scheduled Posts, Media Library, etc. (needs designs) | — |

**Mobile app dependency (outside this repo):** rendering news posts in the feed (`NEWS_ARTICLE` card, in-app article view with `bodyHtml`, external redirect), plus calling the click and read-time endpoints. Without this, Clicks and Engagement will stay at 0.

---

## 8. Testing

- **Backend:** unit tests for the DTO validation (§3.6), time-zone conversion (IST and a DST zone, e.g. Australia/Sydney), and keyword de-duplication. Integration tests for publish (feed `Post` created, series counters updated), category deactivation (blocks new posts, keeps old ones), and the scheduler (`SKIP LOCKED` with two concurrent runs, recovery from stuck `PUBLISHING`).
- **Website:** manual pass on each design state (empty, loading, error, Under Review with publishing disabled, validation errors, 80/180 counters, keyword limit of 6, a 5 MB+ image rejected) at 1280 px and 1440 px, plus a keyboard and screen-reader check on the modals (focus trap, Esc to close).

---

## 9. Open decisions (summary)

1. Which version of the Categories page is final (specialized categories vs supporting keywords; the Published Posts card).
2. What "Drafts – 2 in review" means.
3. What is allowed while the application is Under Review (this plan: everything except Publish and Schedule).
4. Where the cover image and publication time zone are stored (recommended: a new `NewsPublisherProfile`).
5. Default categories activated on approval.
6. Whether the featured image is mandatory for articles.
7. The rules for the popular-post badges.
8. Chart (hand-rolled SVG or `recharts`) and editor (TipTap) libraries.
9. The dashboard route prefix.
10. Autosave for drafts.
