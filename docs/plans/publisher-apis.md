# Publisher Dashboard: APIs and Schema by Screen

Each section covers one screen of the News & Media publisher dashboard (`/publisher`): the database tables it needs, the APIs it calls, and which of those APIs already exist.

- Backend: `pintree-user-server` (Fastify + Prisma).
- Base URL: `NEXT_PUBLIC_USER_API_URL`.
- Every new route sits under **`/v1/news-media`** and uses `Authorization: Bearer <token>`.
- Responses use the standard envelope `{ status, code, message, data }`. The examples below show only `data`.
- **Access:** only a news account (`accountCategory = NEWS_PUBLISHING_BROADCASTING`) whose latest News & Media application is **APPROVED** can call these routes. Any other caller gets 403.

Related plans:
- [news-publisher-dashboard.md](news-publisher-dashboard.md): the overall plan.
- [publisher-website-phase1.md](publisher-website-phase1.md): website phase 1.
- [publisher-overview.md](publisher-overview.md): the Overview screen and its APIs.

| # | Screen | Status |
|---|---|---|
| 1 | [Create News Post](#1-create-news-post) | Specified |

---

## 1. Create News Post

Route: `/publisher/posts/new` (sidebar link "Create News Post"). The design comes in five versions:

| Version | What it shows |
|---|---|
| v1 | The composer: format, arrangement, content, featured image, category, specialized category, keywords, live preview, and Draft / Schedule / Publish buttons |
| v2 | The News Series panel and the **Create News Series** modal, with the toast "News series created successfully." |
| v3 | The **Find a News Series** (Advanced Search) modal, with the toast "News series selected." |
| v4 | The **Schedule News Post** modal: date, 12-hour time, read-only publication time zone, and a summary line |
| v5 | The **Post Scheduled Successfully!** modal, with the toast "News post scheduled successfully." |

### 1.1 Which UI parts call which APIs

| UI element | API | Notes |
|---|---|---|
| Preview header (logo, name, `@handle`) | `GET /me` | Existing |
| News Category dropdown and Specialized Category chips | `GET /categories/active?include=specialized` | Existing. The chips are filtered by the chosen category on the client |
| YouTube **Verify** button and thumbnail | `POST /v1/posts/youtube/preview` | Existing |
| Featured image upload (Browse Files, drag and drop) and the editor's Insert Image | `POST /media/images` | New |
| Series search box and the Find a News Series modal | `GET /series` | New |
| Create News Series modal | `GET /categories/active` + `POST /series` | New |
| Save as Draft | `POST /posts`, then `PUT /posts/:id` on later saves | New |
| Reopen a draft | `GET /posts/:id` | New |
| Publish | `PUT /posts/:id`, then `POST /posts/:id/publish` | New |
| Schedule modal: time zone box | `GET /me` (`timeZoneLabel`) | Existing |
| Schedule modal: Schedule Post button, and the success modal | `PUT /posts/:id`, then `POST /posts/:id/schedule` | New |

**These run in the browser only, with no API call:**
- switching format (Article or YouTube) and read mode (Pintree or Website)
- the 80 and 180 character counters
- the live preview
- adding and removing keyword chips
- selecting a series (it sets `seriesId` in the form; the value is sent on Save, Publish or Schedule)
- the summary line in the Schedule modal ("Scheduled Publication: May 24, 2026 at 09:30 AM (IST)")

### 1.2 API summary

| Kind | API |
|---|---|
| Existing, no change | `GET /v1/news-media/categories/active?include=specialized` |
| Existing, no change | `POST /v1/posts/youtube/preview` |
| Existing, **small change** | `GET /v1/news-media/me`: add `timeZoneName` |
| New: media | `POST /v1/news-media/media/images` |
| New: series | `GET /v1/news-media/series`, `POST /v1/news-media/series` |
| New: posts | `POST /posts`, `PUT /posts/:id`, `GET /posts/:id`, `POST /posts/:id/publish`, `POST /posts/:id/schedule`, `POST /posts/:id/unschedule` |

In total: 9 new endpoints and 1 small change to an existing one.

---

### 1.3 Existing APIs

#### `GET /v1/news-media/me` (built; `timeZoneName` added ✅)
```json
{
  "publicationName": "The Daily Chronicle",
  "handle": "daily_chronicle",
  "logoUrl": "https://…",
  "followersCount": 128000,
  "applicationStatus": "APPROVED",
  "canPublish": true,
  "timeZone": "Asia/Kolkata",
  "timeZoneLabel": "(GMT +05:30) India Standard Time (IST)",
  "timeZoneName": "India Standard Time (IST)"
}
```
`timeZoneName` is **new**. The success modal shows the time zone without the GMT offset. It's computed from `NewsPublisherProfile.timeZone`, so no new column is needed. When the stored zone is missing or isn't a valid IANA name, `/me` and Schedule both fall back to `Asia/Kolkata`. The helpers live in `src/routes/v1/news-media/common/timeZone.ts`.

#### `GET /v1/news-media/categories/active?include=specialized` (built)
```json
{
  "items": [
    { "id": "ckc1", "code": "CAT-010", "name": "Infrastructure",
      "specializedCategories": [ { "id": "cks1", "name": "Highways & Bridges" } ] }
  ]
}
```

#### `POST /v1/posts/youtube/preview` (existing)
- Request: `{ "url": "https://www.youtube.com/watch?v=abc123xyz00" }`
- Response: `{ videoId, title, thumbnailUrl, videoType }`
- An invalid link returns 400, and the message appears under the URL field.

---

### 1.4 New APIs

#### 1. `POST /v1/news-media/media/images?purpose=FEATURED` (multipart/form-data) ✅ Built

| Input | Rule |
|---|---|
| `file` (form field) | One file. JPG, PNG or WebP, up to 5 MB |
| `purpose` (query) | `FEATURED` (default) or `BODY` |

`purpose` is a query parameter, not a form field: `request.file()` only sees form fields sent before the file, so a query parameter is more reliable.

What the server does:
1. Reads the file with a 5 MB limit.
2. Checks the **real** format from the bytes with sharp; the file name and declared type are not trusted.
3. Applies the EXIF orientation, shrinks the image to fit 2048 px (it never enlarges), and re-encodes it to WebP (quality 82). This removes the metadata, including GPS location.
4. Uploads it to R2 under `<timestamp>-news-media/<userId>/<purpose>/<uuid>.webp`.
5. Creates a `NewsMediaAsset` row. If the insert fails, the R2 object is deleted.

Response (201):
```json
{ "id": "cma1", "purpose": "FEATURED",
  "url": "https://cdn…/1766…-news-media/<userId>/featured/<uuid>.webp",
  "key": "1766…-news-media/<userId>/featured/<uuid>.webp",
  "mimeType": "image/webp", "sizeBytes": 248331, "width": 1600, "height": 900,
  "createdAt": "2026-12-25T10:00:00.000Z" }
```
- `mimeType` is always `image/webp`.
- `width` and `height` are the size after resizing.

Send `id` as `featuredImageId` when saving the post. For an image inside the article body, put `url` in the editor.

Errors (all 400, with a message the UI can show as is):
- No file: "Attach an image in the "file" field."
- Empty file: "The image file is empty."
- Over 5 MB: "The image is larger than 5MB."
- Not JPG, PNG or WebP (checked from the bytes): "Upload a JPG, PNG or WebP image."
- Corrupt file: "The image could not be read. Try a different file."

Images over 40 megapixels are also refused, so a hostile file can't exhaust server memory while being decoded.

Code: `src/routes/v1/news-media/media/` (controller, dto, schema, and `service.ts` with `NewsPublisherMediaService`), and tests in `test/news-publisher-media.unit-spec.ts`.

#### 2. `GET /v1/news-media/series?search=&status=ACTIVE&categoryId=&page=1&limit=10` ✅ Built

Query parameters:

| Param | Rules |
|---|---|
| `search` | Optional, at most 100 characters. Matches the **name or any keyword** as a partial match, ignoring case. `%`, `_` and `\` are matched literally. An empty value means no filter. |
| `status` | `ACTIVE` (default), `ARCHIVED` or `ALL` |
| `categoryId` | Optional filter |
| `page` | Default 1 |
| `limit` | Default 10, max 50. The inline search sends `limit=3` and waits 300 ms after typing stops. |

Results include only the caller's own series that aren't deleted. They're sorted by `lastPostAt` newest first (series with no posts last), then by `createdAt` newest first.

Response `data` (message "News series fetched successfully"):
```json
{
  "items": [
    { "id": "csr1", "name": "Kerala Infrastructure Watch", "status": "ACTIVE",
      "category": { "id": "ckc1", "name": "Infrastructure" },
      "keywords": ["Kerala", "Infrastructure", "Transport"],
      "postsCount": 14, "lastPostAt": "2026-12-22T08:10:00Z",
      "createdAt": "2026-11-02T05:00:00Z", "updatedAt": "2026-12-22T08:10:00Z" }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 4, "totalPages": 1 }
}
```
Display text:
- `postsCount` and `lastPostAt` give "14 posts · Last post: 2 days ago". When `lastPostAt` is null, show "No posts yet".
- `pagination.total` gives "Showing 4 active news series".

#### 3. `POST /v1/news-media/series` ✅ Built
```json
{ "categoryId": "ckc1", "name": "High-Speed Rail Corridor 2026",
  "keywords": ["Kerala", "Infrastructure", "Development", "Transport"] }
```
Rules:
- `name` is trimmed and repeated spaces are collapsed. It must then be 1–120 characters.
- `keywords` is optional (default `[]`). Each keyword is trimmed and repeated spaces are collapsed. Empty entries and case-insensitive duplicates are dropped, and the first spelling is kept. At most 6 may remain, each at most 40 characters.
- The category must be active globally (visible) and turned on for this publisher.
- Names are unique per publisher, ignoring case, among series that aren't deleted. The database enforces this with the partial unique index `news_series_publisher_name_unique`.

Response (201, message "News series created successfully."): one item in the same shape as API 2, with `postsCount: 0` and `lastPostAt: null`. The website then selects the new series and shows the toast.

Errors (`additionalDetails.field` names the input to highlight):

| Status | Field | Message |
|---|---|---|
| 409 | `name` | "You already have a news series with this name." Also returned when two requests race. |
| 400 | `categoryId` | "Choose one of your active categories. Turn a category on in Manage Categories first." |
| 400 | various | zod validation, e.g. too many keywords or a name that's too long |

Code: `src/routes/v1/news-media/series/` (controller, dto, schema, service), the shared `news-media/common/keywords.ts`, the `listSeries` / `createSeries` methods in `infrastructure/repositories/newsPublisher.ts`, and tests in `test/news-publisher-series.unit-spec.ts`.

#### APIs 4–7: shared behaviour ✅ Built
- **Who:** approved publishers only. Every route under `/posts` runs the same guard as `/series` and `/media`: signed in, a News & Media account, application approved. Otherwise 403.
- **Body:** the [post body](#15-post-body). Every field is optional. A field that isn't sent is kept; `null` or a blank string clears it. Text is trimmed, and the headline also has repeated spaces collapsed.
- **Response for 4, 5 and 6:** the full post (`NewsPostDetail`). The composer can therefore re-render from the server's copy: the sanitised body, the canonical YouTube link and the resolved names.
  ```json
  { "id": "cnp1", "status": "DRAFT", "format": "ARTICLE", "arrangement": "SERIES",
    "seriesId": "csr1", "series": { "id": "csr1", "name": "Kerala Infrastructure Watch", "status": "ACTIVE" },
    "headline": "…", "summary": "…", "readMode": "EXTERNAL", "bodyHtml": null,
    "externalUrl": "https://…", "youtubeUrl": null, "youtube": null,
    "featuredImageId": "cma1", "featuredImage": { "id": "cma1", "url": "https://…webp", "width": 1600, "height": 900 },
    "imageCaption": "…", "imageAltText": "…",
    "categoryId": "ckc1", "category": { "id": "ckc1", "name": "Infrastructure" },
    "specializedCategoryId": null, "specializedCategory": null, "keywords": ["Kochi"],
    "scheduledAt": null, "scheduledTimeZone": null, "publishedAt": null, "postId": null,
    "failureReason": null, "createdAt": "…", "updatedAt": "…" }
  ```
  For a YouTube post, `youtube` is `{ videoId, title, thumbnailUrl, videoType }`.
- **Draft checks** (APIs 4 and 5) look up only values that changed, so an old draft still saves after, for example, its category was turned off. The checks stop at the first error:

  | Status | Field | Message |
  |---|---|---|
  | 400 | any | zod limits: headline ≤ 80, summary ≤ 180, caption ≤ 200, alt ≤ 250, http(s) link ≤ 1000, ≤ 6 keywords |
  | 404 | `seriesId` | "This news series no longer exists." |
  | 404 | `categoryId` | "This category is no longer available." |
  | 400 | `specializedCategoryId` | "Choose a specialized category of the selected news category." |
  | 404 | `featuredImageId` | "This image is no longer available. Upload it again." (also when it is another publisher's image) |
  | 400 | `youtubeUrl` | "Please enter a valid YouTube video link." |
- **Automatic clean-ups when saving:**
  - `arrangement: INDEPENDENT` clears `seriesId`.
  - A new `categoryId` sent without `specializedCategoryId` clears the old specialized category.
  - The YouTube link is stored in canonical form. The title and thumbnail are fetched if YouTube answers; if it doesn't, the draft still saves without them.
- **Body HTML** is sanitised with `sanitize-html`:
  - Kept: h2, h3, p, br, strong, em, u, ul, ol, li, blockquote, a, img.
  - Converted: b→strong, i→em, h1→h2, h4→h3, div→p.
  - Links open in a new tab with `rel="noopener noreferrer nofollow"`. An unsafe link (e.g. `javascript:`) loses the link but keeps its text.
  - An `<img>` is kept only if it is https and one of this publisher's uploads.
  - A body with nothing readable is saved as `null`. The longest body accepted is 200,000 characters.

#### 4. `POST /v1/news-media/posts` (Save as Draft, the first time) ✅ Built
`format` defaults to `ARTICLE`, and `arrangement` to `INDEPENDENT`. Response 201, message "Draft saved.".

#### 5. `PUT /v1/news-media/posts/:id` (later saves) ✅ Built
- Allowed while the status is `DRAFT`, `SCHEDULED` or `FAILED`. Response 200, message "Draft saved.".
- A **scheduled** post must stay publishable. If the change breaks a publish rule, the response is 422 (same shape as API 7) and nothing is saved.
- Errors:
  - 404 "News post not found." when it is missing, deleted or another publisher's.
  - 409 "This post is already published." (`details.message: "POST_ALREADY_PUBLISHED"`).
  - The status is checked again in the same database write, so a publish that lands at the same moment can't be overwritten.

#### 6. `GET /v1/news-media/posts/:id` (reopen a draft) ✅ Built
Returns the full post. A deleted series or image is returned as `null`, but its id stays, so the composer can say "no longer available".

#### 7. `POST /v1/news-media/posts/:id/publish` ✅ Built
No body. The website saves first with API 5, then calls this. The server runs the [full checks](#16-validation) and re-checks the YouTube video, then publishes (see [1.8](#18-what-publish-does)). Response 200, message "News post published successfully.":
```json
{ "id": "cnp1", "status": "PUBLISHED", "publishedAt": "2026-12-24T10:02:00Z", "postId": "cpost9" }
```
Errors:
- **422** lists **every** field to fix at once, in the standard validation shape:
  ```json
  { "status": "error", "code": 422, "message": "Fix the highlighted fields before publishing.",
    "error": { "type": "VALIDATION_ERROR",
               "details": [ { "field": "headline", "message": "Enter a headline" },
                            { "field": "imageAltText", "message": "Add alt text for the featured image" } ] } }
  ```
  Possible fields:

  | Field | Message |
  |---|---|
  | `headline` | "Enter a headline" |
  | `summary` | "Enter a summary" (YouTube: "Enter a news caption") |
  | `readMode` | "Choose where readers read the full story" |
  | `bodyHtml` | "Write the full story" |
  | `externalUrl` | "Enter the link to the story on your website" |
  | `featuredImageId` | "This image is no longer available. Upload it again." |
  | `imageAltText` | "Add alt text for the featured image" |
  | `youtubeUrl` | "Add a YouTube link", or YouTube's own message (video unavailable, or YouTube didn't answer) |
  | `categoryId` | "Choose a news category" / "This category is turned off for your publication. Choose another one." |
  | `specializedCategoryId` | "Choose a specialized category of the selected news category" |
  | `seriesId` | "Choose a news series" / "This news series no longer exists" / "This news series is archived. Choose an active series." |
- **409** "This post is already published.", or "This post changed while it was being published. Review it and publish again." The second one means the post was saved between the checks and the publish; publishing only goes ahead if `updatedAt` is unchanged.
- **403** when the account isn't approved, from the guard.

The featured image is **not** required (open question 1); alt text is required only when there is one.

Code: `src/routes/v1/news-media/posts/` (controller, dto, schema, service, bodyHtml), the post methods in `infrastructure/repositories/newsPublisher.ts` (`publishNewsPost` is the transaction), and tests in `test/news-publisher-posts.unit-spec.ts`.

#### 8. `POST /v1/news-media/posts/:id/schedule` ✅ Built
Request: `{ "date": "2026-05-24", "time": "09:30" }`
- `date` is `YYYY-MM-DD` and must be a real calendar date.
- `time` is 24-hour `HH:mm`, in the publication's time zone. The modal shows 12-hour time and the website converts it, so "09:30 PM" is sent as `"21:30"`. A 12-hour value gets a 400.
- The server converts the date and time to UTC using `NewsPublisherProfile.timeZone`, and handles daylight saving.
- Save first with API 5; Schedule checks the saved copy. It runs the same full checks as Publish, including the YouTube re-check.
- Allowed while `DRAFT`, `SCHEDULED` or `FAILED`. Calling it on a scheduled post moves it to the new time.

Response 200, message "News post scheduled successfully.". The success modal displays it:
```json
{ "id": "cnp1", "status": "SCHEDULED",
  "scheduledAt": "2026-05-24T04:00:00Z",
  "localDate": "2026-05-24", "localTime": "09:30",
  "timeZone": "Asia/Kolkata",
  "timeZoneLabel": "(GMT +05:30) India Standard Time (IST)",
  "timeZoneName": "India Standard Time (IST)" }
```
The label and name are computed for the scheduled moment, so a summer date shows summer time.

Errors (422s use the same `error.details` shape as API 7):

| Status | Field | Message |
|---|---|---|
| 422 | `time` | "Choose a time at least 5 minutes from now" (today, too soon) |
| 422 | `date` | "Choose today or a future date" (a past day) |
| 422 | `date` | "Choose a date within the next year" |
| 422 | `time` | "This time is skipped when the clocks change. Choose another time." (DST zones only) |
| 422 | various | the publish checks, with the message "Fix the highlighted fields before scheduling." |
| 409 | `status` | "This post is already published." |
| 409 | `updatedAt` | "This post changed while it was being scheduled. Review it and schedule again." |

#### 9. `POST /v1/news-media/posts/:id/unschedule` ✅ Built
- Not used on this screen; the Scheduled Posts page will need it.
- `SCHEDULED` or `FAILED` → `DRAFT`. It clears `scheduledAt`, `scheduledTimeZone` and `failureReason`.
- A draft is returned unchanged; a published post gets a 409.
- Response 200, message "News post moved to drafts.": the full post, as in API 6.

#### The scheduler ✅ Built
`src/plugins/news-post-scheduler.ts` is registered in `src/plugins/index.ts`.
- **Timing:** it runs every minute (`NEWS_POST_SCHEDULER_INTERVAL_MS` changes this), so a post goes out within about a minute of its time.
- **Turning it off:** `NEWS_POST_SCHEDULER_ENABLED=false`. It is always off in tests.
- **Each run:** it takes up to 20 due `SCHEDULED` posts, oldest first, and handles them one at a time. A run never overlaps the previous one.
- **Each post:**
  1. Is the publication still a News & Media account, approved? If not → `FAILED` with "The publication is not approved to publish."
  2. Does the post still pass the full publish checks? If not → `FAILED`, with the messages joined in `failureReason`. For example, its category was turned off.
  3. If the only problem is YouTube not answering, it stays `SCHEDULED` and is retried each run for up to an hour after its time, then → `FAILED`. A video that has been removed fails at once.
  4. Otherwise it is published the same way as API 7. `publishedAt` is the actual publish time.
- **Changed meanwhile:** a post edited, unscheduled or deleted while the run was working on it is skipped, and the next run sees the new state.
- **Database errors:** these leave the post `SCHEDULED` for the next run.
- **Several server instances:** safe. Each post is claimed in the same database write that publishes it, so it is published once.
- **Not yet:** a notification to the publisher when a scheduled post fails.

Code: the schedule methods in `posts/service.ts` (`schedulePost`, `unschedulePost`, `publishDueScheduledPosts`), the repository methods `scheduleNewsPost`, `unscheduleNewsPost`, `findDueScheduledPosts` and `markNewsPostFailed`, and tests in `test/news-publisher-schedule.unit-spec.ts`.

---

### 1.5 Post body
Used by APIs 4 and 5.
```json
{
  "format": "ARTICLE",
  "arrangement": "SERIES",
  "seriesId": "csr1",
  "headline": "Kochi metro phase 2 gets final nod",
  "summary": "The state cabinet approved…",
  "readMode": "EXTERNAL",
  "bodyHtml": null,
  "externalUrl": "https://dailychronicle.in/news/kochi-metro",
  "youtubeUrl": null,
  "featuredImageId": "cma1",
  "imageCaption": "Photo: Staff",
  "imageAltText": "Metro pillars under construction",
  "categoryId": "ckc1",
  "specializedCategoryId": "cks1",
  "keywords": ["Kochi", "Metro"]
}
```
For a YouTube post, the "News Caption" field is saved in `summary`.

### 1.6 Validation

| Field | Draft | Publish and Schedule |
|---|---|---|
| `headline` | ≤ 80 | Required, 1–80 |
| `summary` | ≤ 180 | Required, 1–180 |
| `readMode` (article) | Optional | Required |
| `bodyHtml` | Sanitised | Required when `readMode = PINTREE`. Allowed tags: h2, p, strong, em, ul, ol, li, blockquote, a[href], img[src from our CDN] |
| `externalUrl` | http(s), ≤ 1000 | Required when `readMode = EXTERNAL` |
| `youtubeUrl` | Format check | Required for YouTube posts, checked through the YouTube preview service |
| `featuredImageId` | Must belong to this publisher | Same |
| `imageAltText` | ≤ 250 | Required when a featured image is set |
| `imageCaption` | ≤ 200 | ≤ 200 |
| `categoryId` | Optional | Required; active globally and for this publisher |
| `specializedCategoryId` | Must belong to `categoryId` | Same |
| `keywords` | ≤ 6, each 1–40, trimmed, duplicates removed | Same |
| `seriesId` | Must belong to this publisher | Required when `arrangement = SERIES`; the series must be `ACTIVE` |

### 1.7 How errors appear in the UI
| Error | UI |
|---|---|
| 422 with `errors[]` | A message under each field, and the page scrolls to the first one |
| 403 `PUBLISHER_NOT_APPROVED` | A toast. The shell already blocks unapproved accounts |
| 404 series or category gone | A toast, then the series list or categories reload |
| 409 `SERIES_NAME_TAKEN` | Shown inside the Create Series modal |
| 409 `POST_ALREADY_PUBLISHED` | A toast, then a link to the post |

### 1.8 What Publish does
Everything below runs in one transaction:
1. Run the full checks again.
2. Create the feed `Post`:
   - `postType` is `NEWS_ARTICLE`, or `YOUTUBE` for a YouTube post.
   - `headline`, `content = summary`, the YouTube fields, `publishedAt = now()`, privacy `EVERYONE`.
   - For an article with a featured image, also create a `PostMedia` row.
3. On the `NewsPost`, set `postId`, `status = PUBLISHED` and `publishedAt`.
4. If the post is in a series, add 1 to `NewsSeries.postsCount` and set `lastPostAt`.
5. After the commit, notify followers and add the post to feeds, using the same path as `POST /v1/posts`.

Drafts and scheduled posts never create a `Post` row, so they can't leak into the feed.

---

### 1.9 Schema (`pintree-user-server/prisma/schema.prisma`)

#### New enums
```prisma
enum NewsPostFormat {
  ARTICLE
  YOUTUBE
}

enum NewsPostArrangement {
  INDEPENDENT
  SERIES
}

enum NewsReadMode {
  PINTREE   // full story inside Pintree (bodyHtml)
  EXTERNAL  // redirect to publisher website (externalUrl)
}

enum NewsPostStatus {
  DRAFT
  SCHEDULED
  PUBLISHING // claimed by the scheduler, being published
  PUBLISHED
  FAILED
}

enum NewsSeriesStatus {
  ACTIVE
  ARCHIVED
}

enum NewsMediaPurpose {
  FEATURED // featured image of an article
  BODY     // image inserted inside the article body
  COVER    // publication cover image (later)
}
```

#### New models
```prisma
/// A coverage series that groups related news posts, e.g. "Kerala Infrastructure Watch".
/// Name is unique per publisher (case-insensitive, non-deleted) via a partial index in the migration.
model NewsSeries {
  id              String           @id @default(cuid())
  publisherUserId String           @map("publisher_user_id") // users.user_credential_id of the news account
  categoryId      String           @map("category_id")
  name            String           @db.VarChar(120)
  keywords        String[]         @default([]) // max 6, each 1–40 chars, enforced in DTO
  status          NewsSeriesStatus @default(ACTIVE)
  postsCount      Int              @default(0) @map("posts_count") // published posts only
  lastPostAt      DateTime?        @map("last_post_at")
  createdAt       DateTime         @default(now()) @map("created_at")
  updatedAt       DateTime         @updatedAt @map("updated_at")
  deletedAt       DateTime?        @map("deleted_at")

  publisher User               @relation("PublisherNewsSeries", fields: [publisherUserId], references: [userCredentialId], onDelete: Cascade)
  category  NewsMasterCategory @relation(fields: [categoryId], references: [id])
  newsPosts NewsPost[]

  @@index([publisherUserId, status, deletedAt])
  @@index([publisherUserId, lastPostAt])
  @@index([categoryId])
  @@map("news_series")
}

/// A news post by a publisher. Drafts and scheduled posts live only here.
/// A feed `Post` row is created only when it is published (postId is set then).
model NewsPost {
  id              String              @id @default(cuid())
  publisherUserId String              @map("publisher_user_id")
  postId          String?             @unique @map("post_id") // linked feed Post, set on publish
  format          NewsPostFormat
  arrangement     NewsPostArrangement @default(INDEPENDENT)
  seriesId        String?             @map("series_id")

  // Content (nullable so partial drafts can be saved)
  headline    String?       @db.VarChar(80)
  summary     String?       @db.VarChar(180) // article summary, or YouTube "News Caption"
  readMode    NewsReadMode? @map("read_mode")
  bodyHtml    String?       @map("body_html") @db.Text // sanitised on the server
  externalUrl String?       @map("external_url") @db.VarChar(1000)

  // YouTube (filled from POST /v1/posts/youtube/preview)
  youtubeUrl          String?           @map("youtube_url") @db.VarChar(500)
  youtubeVideoId      String?           @map("youtube_video_id") @db.VarChar(20)
  youtubeTitle        String?           @map("youtube_title") @db.VarChar(300)
  youtubeThumbnailUrl String?           @map("youtube_thumbnail_url") @db.VarChar(1000)
  youtubeVideoType    YoutubeVideoType? @map("youtube_video_type")

  // Featured image (article only)
  featuredImageId String? @map("featured_image_id")
  imageCaption    String? @map("image_caption") @db.VarChar(200)
  imageAltText    String? @map("image_alt_text") @db.VarChar(250)

  // Classification
  categoryId            String?  @map("category_id")
  specializedCategoryId String?  @map("specialized_category_id") // must belong to categoryId
  keywords              String[] @default([]) // max 6

  // Lifecycle
  status            NewsPostStatus @default(DRAFT)
  scheduledAt       DateTime?      @map("scheduled_at")        // UTC
  scheduledTimeZone String?        @map("scheduled_time_zone") @db.VarChar(64) // IANA, copied from profile
  publishedAt       DateTime?      @map("published_at")
  failureReason     String?        @map("failure_reason") @db.Text

  // Analytics counters (filled in the analytics phase)
  clicksCount      Int @default(0) @map("clicks_count")
  readsCount       Int @default(0) @map("reads_count")
  totalReadSeconds Int @default(0) @map("total_read_seconds")

  createdAt DateTime  @default(now()) @map("created_at")
  updatedAt DateTime  @updatedAt @map("updated_at")
  deletedAt DateTime? @map("deleted_at")

  publisher           User                     @relation("PublisherNewsPosts", fields: [publisherUserId], references: [userCredentialId], onDelete: Cascade)
  post                Post?                    @relation("NewsPostFeedPost", fields: [postId], references: [id])
  series              NewsSeries?              @relation(fields: [seriesId], references: [id])
  featuredImage       NewsMediaAsset?          @relation("NewsPostFeaturedImage", fields: [featuredImageId], references: [id])
  category            NewsMasterCategory?      @relation(fields: [categoryId], references: [id])
  specializedCategory NewsSpecializedCategory? @relation(fields: [specializedCategoryId], references: [id])

  @@index([publisherUserId, status, deletedAt])
  @@index([publisherUserId, publishedAt])
  @@index([publisherUserId, updatedAt])
  @@index([status, scheduledAt]) // scheduler query
  @@index([seriesId])
  @@index([categoryId])
  @@map("news_posts")
}

/// An image uploaded by a publisher (featured image, body image, cover).
/// Also the source for the Media Library page later.
model NewsMediaAsset {
  id              String           @id @default(cuid())
  publisherUserId String           @map("publisher_user_id")
  purpose         NewsMediaPurpose
  url             String           @db.VarChar(1000)
  key             String           @unique @db.VarChar(500) // R2 object key
  mimeType        String           @map("mime_type") @db.VarChar(50) // image/jpeg | image/png | image/webp
  sizeBytes       Int              @map("size_bytes") // ≤ 5 MB
  width           Int?
  height          Int?
  originalName    String?          @map("original_name") @db.VarChar(255)
  createdAt       DateTime         @default(now()) @map("created_at")
  deletedAt       DateTime?        @map("deleted_at")

  publisher       User       @relation("PublisherNewsMedia", fields: [publisherUserId], references: [userCredentialId], onDelete: Cascade)
  featuredInPosts NewsPost[] @relation("NewsPostFeaturedImage")

  @@index([publisherUserId, createdAt])
  @@index([publisherUserId, purpose, deletedAt])
  @@map("news_media_assets")
}
```

#### Changes to existing models
```prisma
enum PostType {
  PHOTO
  ALBUM
  VIDEO
  YOUTUBE
  NEWS_ARTICLE // new: published article news post (YouTube news posts keep YOUTUBE)
}

model Post {
  // ...existing fields...
  newsPost NewsPost? @relation("NewsPostFeedPost") // new back-relation, no new column
}

model User {
  // ...existing fields...
  newsSeries      NewsSeries[]     @relation("PublisherNewsSeries")
  newsPosts       NewsPost[]       @relation("PublisherNewsPosts")
  newsMediaAssets NewsMediaAsset[] @relation("PublisherNewsMedia")
}

model NewsMasterCategory {
  // ...existing fields...
  series    NewsSeries[]
  newsPosts NewsPost[]
}

model NewsSpecializedCategory {
  // ...existing fields...
  newsPosts NewsPost[]
}
```

#### Extra SQL in the migration
Prisma can't express this index, so add it to the migration by hand:
```sql
CREATE UNIQUE INDEX news_series_publisher_name_unique
  ON news_series (publisher_user_id, lower(name))
  WHERE deleted_at IS NULL;
```

#### Which API uses which table
| API | Tables |
|---|---|
| `POST /media/images` | Creates a `NewsMediaAsset` row |
| `GET` and `POST /series` | `NewsSeries`. The unique index above returns 409 for a duplicate name |
| `POST`, `PUT` and `GET /posts` | `NewsPost` with `status = DRAFT` |
| `POST /posts/:id/publish` | Creates `Post` and `PostMedia` rows; updates `NewsPost` and `NewsSeries` |
| `POST /posts/:id/schedule` | `NewsPost.status = SCHEDULED`, `scheduledAt`, `scheduledTimeZone` |

Not in this screen: `NewsPostDailyStat` and `NewsPostDailyViewer`. They belong to the analytics phase ([publisher-overview.md](publisher-overview.md)).

---

### 1.10 Build order
All built in `pintree-user-server`, and not yet run against a database:
1. ✅ Schema and migration: the enums, `NewsSeries`, `NewsPost`, `NewsMediaAsset`, the `PostType` value, and the partial index.
2. ✅ `POST /media/images`.
3. ✅ `GET` and `POST /series`.
4. ✅ `POST`, `PUT` and `GET /posts`, plus `POST /posts/:id/publish`.
5. ✅ `POST /posts/:id/schedule` and `unschedule`, plus the scheduler job that publishes due posts.
6. ✅ Add `timeZoneName` to `/me`.

### 1.11 Open questions
1. Is the featured image **required** for an article? The design marks only Alt Text as required.
2. Is the YouTube "News Caption" stored in `summary` (this plan), or in its own field?
3. Are images inside the article body allowed in v1? The editor has an Insert Image button.
4. Should drafts autosave, for example every 30 seconds?
5. If a series' category is deactivated later, can new posts still be added to that series?
