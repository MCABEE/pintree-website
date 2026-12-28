# Plan: News Posts page

Status: server APIs committed on user-server branch `pin-127` (section 3), not deployed. Website pages built on `PW-19` and checked against a fake API only. No design has been received, so the layout follows the Categories page.

`/publisher/posts` lists every news post of the publication: drafts, scheduled, published and failed. From here people reopen a draft, change a schedule, look at a published post, or delete one. Today a saved draft can only be reopened if you still have its link.

The same list also gives us the **Scheduled Posts** page (`/publisher/scheduled`), so the plan covers both.

## 1. What exists already

| Needed | State |
|---|---|
| Table `news_posts` with status, dates, author and `deletedAt` | Exists |
| Reopen, edit, publish, schedule, reschedule, move back to drafts | APIs exist |
| Composer that opens a draft: `/publisher/posts/new?draft=<id>` | Exists |
| Views per post (`Post.viewsCount`, counted by the feed) | Exists |
| List of posts | Built: `GET /posts` |
| Delete a post | Built: `DELETE /posts/:id` |

**No database change is needed.** Migrations v1_79 to v1_84 must still be applied to dev first.

## 2. The page

**Heading:** "News Posts", a short subtitle, and a **Create News Post** button.

**Tabs with counts:** All, Published, Scheduled, Drafts. A **Failed** tab appears only when a scheduled post could not be published.

**Filters:** search by headline, category, format (Article or YouTube). Tab, filters and page number are kept in the web address, so Back and refresh work.

**Each row:**

| Column | Content |
|---|---|
| Post | Thumbnail (featured image or YouTube picture), headline or "Untitled draft", category, series name |
| Status | Draft, Scheduled, Published, Failed (with the reason), or Removed |
| Date | "Edited …", "Scheduled for …" or "Published …", in the publication's time zone |
| By | The member who published, scheduled or last edited it. Empty for posts from before member login |
| Views | Published posts only |
| Actions | See below |

**Removed** means the feed post is gone, for example deleted from the Pintree app or by moderation, while the news post still says Published.

**Actions by status:**

| Status | Actions |
|---|---|
| Draft | Edit, Delete |
| Scheduled | Edit, Reschedule, Move to drafts, Delete |
| Failed | Edit, Reschedule, Move to drafts, Delete |
| Published | View (read-only popup), Delete |
| Removed | View, Delete |

**Other states:** loading rows, error with "Try again", "No news posts yet" with a Create button, and "No posts match these filters" with Clear filters. On a phone, each row becomes a card.

**Scheduled Posts page:** the same list fixed to Scheduled and Failed, soonest first, without tabs.

## 3. APIs (user-server, `/v1/news-media`)

### 3.1 `GET /posts` (new)

Query: `status` (ALL, or any of PUBLISHED, SCHEDULED, DRAFT, FAILED separated by commas, e.g. `SCHEDULED,FAILED`), `search` (headline), `categoryId`, `format`, `page`, `limit` (default 10, at most 50).

```json
{
  "items": [{
    "id": "…", "status": "PUBLISHED", "removed": false, "format": "ARTICLE",
    "headline": "…", "thumbnailUrl": "…",
    "category": { "id": "…", "name": "Politics" },
    "series": { "id": "…", "name": "…" },
    "updatedAt": "…", "scheduledAt": null, "publishedAt": "…", "failureReason": null,
    "by": { "id": "…", "name": "Asha" },
    "views": 1200,
    "canDelete": true
  }],
  "counts": { "all": 24, "published": 12, "scheduled": 3, "drafts": 8, "failed": 1 },
  "pagination": { "page": 1, "limit": 10, "total": 24, "totalPages": 3 }
}
```

- Order: Published by publish date, Scheduled by scheduled time (soonest first), the rest by last change.
- `counts` follow the search, category and format, but not the chosen tab.
- The article body is not sent, so the list stays light.
- `views` is null unless the post is in the feed.
- `canDelete` follows the rules in 3.2 (false until a member is confirmed), so the page never shows a button that will be refused.

### 3.2 `DELETE /posts/:id` (new)

| Post | Who may delete |
|---|---|
| Draft, Scheduled, Failed | Any confirmed member |
| Published, Removed | Owner and Admins |

In one transaction:
1. Mark the news post as deleted. This applies only if its status hasn't changed meanwhile, so deleting a scheduled post at the moment it goes out returns 409 instead of leaving it in the feed.
2. For a published post, also mark the feed post as deleted.
3. If it was in a series, correct the series' post count and last post date.
4. Write `POST_DELETED` with the headline to the Activity Log.

After that, remove the post from followers' saved feeds and from search. An error there is only logged, as with normal posts.

Errors: 403 `MEMBER_REQUIRED` or `MANAGERS_ONLY`, 404 not found, 409 `POST_CHANGED`. Rows are only marked as deleted, so support could restore one.

### 3.3 Used as they are

`GET /posts/:id` (View), `POST /posts/:id/schedule` (Reschedule), `POST /posts/:id/unschedule` (Move to drafts), `GET /categories/active` (category filter).

### 3.4 Feed and reader changes

- **`GET /v1/news/posts/:postId`** (new, any signed-in user): the full story behind a feed post, by the feed post's id. Sends only the text or link that is in use, never unused draft text. The mobile app needs it for an article screen.
- **Followers see a new news post at once.** It is added on top of their saved feed. This now also works for normal posts with the V1 feed setting, and no longer creates a feed with a single post.
- **Views of articles are counted.** `POST /v1/feed/posts/:postId/view` accepts `NEWS_ARTICLE`; the app must send it.
- **The normal post APIs leave news posts alone.** They refuse the type `NEWS_ARTICLE` (400) and refuse to change or delete a post of the dashboard (403 `NEWS_POST`).

## 4. Website

| File | Purpose |
|---|---|
| `app/publisher/posts/page.js`, `app/publisher/scheduled/page.js` | The two pages |
| `components/publisher/posts-list/NewsPostsView.jsx` | Tabs, filters, list, paging |
| `…/PostRow.jsx`, `PostStatusPill.jsx` | One row, one status |
| `…/PostDetailsModal.jsx` | Read-only view of a published post |
| `…/DeletePostDialog.jsx` | Confirmation. For a published post it says the post disappears from the feed |
| `utils/newsPublisher.js` | `fetchNewsPosts`, `deleteNewsPost` |

- **Reused:** `ScheduleModal` for Reschedule, `FeedPreview` in the View popup, `Modal`, `Toast`.
- **Shared with Categories:** the page-number control and the way filters are kept in the address move into shared files instead of being copied.
- **Composer:** after publishing, scheduling or saving a draft, add a link to News Posts.
- **Overview page:** its "Recent Posts" section can use the same API later.

## 5. Watch out for

- **Views must not change the "Edited" date.** The database updates that date on every write. Views are stored on the feed post, so v1 is safe. When clicks and reads are counted on the news post later, they must not touch it.
- **Editing the feed post in the app.** A normal feed post can be edited through the app's own API. For news posts this is now blocked (3.4).

## 6. Questions for you

| # | Question | Recommendation |
|---|---|---|
| 1 | Can published posts be deleted? | Yes, by the owner and admins only |
| 2 | Can published posts be edited? | Not in this version; the server refuses it today. Corrections need their own plan (show "Updated"? keep the old text?) |
| 3 | Do Editors see everyone's drafts? | Yes. It is one newsroom, and the row shows who edited it |
| 4 | "View" opens a popup or the public page? | A popup. The website has no public page for a post yet |
| 5 | Is there a design for this page? | If not, it follows the Categories page |

## 7. Build order

1. **User-server:** `GET /posts` with counts and filters. Done.
2. **User-server:** `DELETE /posts/:id`. Done.
3. **Website:** News Posts page with tabs, filters and paging.
4. **Website:** Delete, Reschedule, Move to drafts and the View popup.
5. **Website:** Scheduled Posts page and the links from the composer.

## 8. Tests

- **Server:** each status, search and filter; counts; order; paging; nothing from another publication or deleted; a removed feed post; who may delete what; deleting while the scheduler publishes; series count after a delete; the Activity Log row.
- **Test database:** the delete transaction and the list order on real tables.
- **Browser:** every state above, filters kept after refresh and Back, delete errors, Editor compared with Owner, double clicks, phone width.
