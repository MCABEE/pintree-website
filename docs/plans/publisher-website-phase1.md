# Publisher Dashboard: Website, Phase 1

This plan covers step 3 of [news-publisher-dashboard.md](news-publisher-dashboard.md): the `/publisher` dashboard frame and the News Categories page in **pintree-website**.

**Done when:** a News & Media account logs in at `/login` and lands on `/publisher`. It sees its publication header and the Under Review banner. On the Categories page it can search, filter, view, activate and deactivate categories.

Decisions already taken: the route prefix is `/publisher`; the newer Categories design (Specialized Categories) is the one to build. **Only APPROVED accounts can open the dashboard.** Every other status sees an application status page instead. The API enforces the same rule: `/news-media/me` answers any News & Media account, and every other `/news-media/*` route returns 403 until the application is approved. This replaces the earlier plan to block only Publish and Schedule.

---

## 1. What already exists

| Piece | Where | State |
|---|---|---|
| Publisher API (`/v1/news-media/me`, `categories/*`) | pintree-user-server, `src/routes/v1/news-media` | Pushed. It needs migrations v1_79–v1_81 on dev before it works there |
| API client | `src/utils/newsPublisher.js` (untracked) | Done. It has `fetchPublisherMe`, `isNewsPublisherSession`, `fetchCategorySummary`, `fetchCategories`, `fetchCategory`, `setCategoryActive`, `fetchActiveCategories`, plus label maps and `formatCompactNumber`. Errors carry `status` (401 = logged out, 403 = not a news account) |
| Session helpers | `src/utils/auth.js` | `getValidAccessToken` (refreshes the token), `authenticatedFetch`, `clearAuthSession` |
| Reusable UI | `Pagination.jsx`, `onboarding/Icon.jsx` (react-icons `Md*`), `onboarding/CustomDropdown.jsx` | Reuse as they are |
| Patterns to copy | coupler-admin-2.0: `useDialogFocus.js`, and the request-id guard and URL state in `NewsCategoriesView.jsx` | Copy, don't import (different repo) |

**Gaps found while planning:**
1. `/login` calls the general `POST /auth/login`. It accepts news accounts, but its response does not say the account is a publisher. The website has to ask `/news-media/me` (see §4).
2. The root layout (`src/app/layout.js`) renders `<Navbar />` on every page. The dashboard has its own top bar, so the Navbar must step aside on `/publisher` (see §3.2).

---

## 2. Routes

```
src/app/publisher/
  layout.js                → server file: metadata ("Publisher Dashboard") + <PublisherShell>{children}</PublisherShell>
  page.js                  → Overview (phase 1: banner + quick actions only)
  categories/page.js       → News Categories, with <Suspense> around the view (it uses useSearchParams)
  [...rest]/page.js        → "Coming soon" for sidebar items without designs
```

Notes from the Next 16 docs (`node_modules/next/dist/docs/01-app`):
- `layout.js` stays a Server Component for `metadata`; the shell is a `"use client"` component inside it.
- `params` is a Promise in layouts and pages. `[...rest]` doesn't need to read it.
- A client component that calls `useSearchParams` must sit inside `<Suspense>`, otherwise `next build` fails on the static prerender.
- No `proxy.js` (the old middleware) guard: the token lives in `localStorage`, so the server can't see it. The guard is client-side (§3.1).

---

## 3. Dashboard frame

### 3.1 `PublisherShell` (client): guard and data

On mount:
1. `fetchPublisherMe()`.
   - **401** → `router.replace("/login?redirect=/publisher")`.
   - **403** (personal account) → a full-page message: "This dashboard is for News & Media accounts." It has two buttons, "Go to my account" (`/account`) and "Create a News & Media account" (`/onboarding/news-media`).
   - **Network or 5xx** → full-page error with Retry.
2. Until then, show a skeleton of the frame (top bar, header and sidebar outlines). Never flash the page content.
3. On success, put `me` in a `PublisherContext` (`{ me, reloadMe }`) so pages can use `canPublish`, `timeZoneLabel` and so on without fetching again.
4. Wrap children in `ToastProvider`.

### 3.2 Hiding the site Navbar

In `Navbar.jsx`, if `pathname.startsWith("/publisher")`, return `null`. This is a one-line change; a route-group refactor of the root layout would touch every page. Pages under `/publisher` don't include `<Footer />`.

### 3.3 Components (`src/components/publisher/`)

| Component | Content |
|---|---|
| `PublisherShell.jsx` | Guard, context, skeleton and error states, layout grid (sidebar 260 px + content) |
| `PublisherTopBar.jsx` | Pintree logo (links to `/publisher`), bell and help icons (no action yet), user menu with publication name, "Owner", and Log out (`clearAuthSession()` → `/login`) |
| `PublicationHeader.jsx` | Cover (`me.coverUrl`, or a brand gradient), logo (`me.logoUrl`, or the initials), name, status badge (`APPLICATION_STATUS_LABELS`), "128K Followers" (`formatCompactNumber`), type label, language. Buttons: Get Verified (hidden when `isVerified`) and View Public Page (both "Coming soon" toasts for now) |
| `PublisherSidebar.jsx` | The sections and items from the design. Active item from `usePathname()`. Items without a page go to `/publisher/<slug>` (caught by `[...rest]`) |
| `StatusBanner.jsx` | Variants: Under Review / Verification in Progress (blue, "Publishing access will be enabled once your account is approved"), Action Required (amber, with notes), Rejected (red), none when Approved. "View Application Details" → `/onboarding/news-media` |
| `ComingSoon.jsx` | Used by `[...rest]` |
| `ui/Modal.jsx` + `ui/useDialogFocus.js` | Esc to close, focus trap, return focus, `role="dialog"`, `aria-modal` |
| `ui/ConfirmDialog.jsx` | Title, body, Cancel, confirm button (`tone="danger"` for red), busy state |
| `ui/Toast.jsx` (`ToastProvider`, `useToast`) | Bottom-right stack, auto-hide after 4 s, `role="status"` |

Mobile (under 1024 px): the sidebar becomes a drawer opened from the top bar. The designs are desktop-only, so keep this simple.

---

## 4. Login and onboarding changes

**`src/app/login/page.js`.** After a successful password **or** Google login, and before choosing `redirectUrl`:
```js
const redirectParam = searchParams.get("redirect");
if (!redirectParam && targetAction !== "delete_account" && (await isNewsPublisherSession())) {
  redirectUrl = "/publisher";
}
```
Do the same in the "already logged in" auto-redirect at the top of the page (around line 60). This costs one extra request per login. The alternative is to add `accountCategory` to the `/auth/login` response, which is a server change; it can replace this later.

**Step 5 success screen** (`Step5AccountCredentials.jsx`). After a successful submit the session is the news account's, so add a **"Go to Dashboard"** button → `/publisher`. Keep the existing success content.

---

## 5. Overview page (phase 1 scope)

Only what works without analytics:
- `StatusBanner`
- Quick Actions: Create News Post and Create News Series ("Coming soon" toasts until phase 2), and Manage Categories → `/publisher/categories`.
- One card: "Your dashboard stats will appear here once you start publishing."

The stat cards, chart and post lists come in phase 4. Don't show fake numbers.

---

## 6. News Categories page

### 6.1 Layout (`src/components/publisher/categories/`)

| Component | Content |
|---|---|
| `CategoriesView.jsx` | Page state and data. Info strip: "Pintree maintains the master category library…" |
| `CategoryStats.jsx` | 4 cards from `fetchCategorySummary()`: Total, Specialized, Active, Inactive |
| `CategoryTable.jsx` | Search, tabs All / Active / Inactive with counts from the summary, sort select (A–Z, Z–A), table, `Pagination` |
| `CategoryDetailsModal.jsx` | Name, code, status, description, all specialized categories (chips), alternative search terms, "Your Publication Usage" (published posts, which will be 0 until phase 2, and status). Close |

Table columns: **No.** (`(page-1)*limit + i + 1`), **Category Name** with the code underneath, **Specialized Categories** (the 3 chips, then "+N more" when `specializedCount > 3`), **Status** pill, **Actions** (View Details, plus **Activate** or **Deactivate** chosen from `status`; this fixes design inconsistency 2).

### 6.2 Behaviour

- **URL state:** `?q=&status=&sort=&page=`. Read with `useSearchParams` and write with `router.replace` (no history spam). Invalid values fall back to the defaults. The limit is fixed at 10, as in the design.
- **Search:** debounced by 300 ms; it resets to page 1.
- **Changing a tab or sort** resets to page 1.
- **Request-id guard:** ignore responses that arrive after a newer request.
- **If a page is empty after a change** (for example the last item on page 3 was deactivated under the Active tab), step back one page.
- **States:**
  - loading: 10 skeleton rows, or a dimmed table on refetch
  - empty with no search: "No categories yet"
  - empty with a search: "No categories match '…'" plus Clear search
  - error: message plus Retry
- **Activate or Deactivate:**
  - It opens a `ConfirmDialog` with the design's text. Deactivate uses the red button.
  - On confirm it calls `setCategoryActive(id, bool)`.
  - On success: close the dialog, toast "Category activated successfully." or "Category deactivated successfully.", update the row from the response, and refetch the summary. Also refetch the list when a status tab is selected, because the row may now belong to the other tab.
  - On error: keep the dialog open and show the message inside it.
  - A 404 means Pintree disabled the category meanwhile: toast it, then refetch.
- **View Details:** open the modal and fetch with `fetchCategory(id)` (spinner inside it). On error, show the message and a Retry.
- **401 from any call** → `/login?redirect=/publisher/categories`.

---

## 7. Work order

| # | Task | Files |
|---|---|---|
| 1 | Shared UI: Modal, useDialogFocus, ConfirmDialog, Toast | `components/publisher/ui/*` |
| 2 | Shell: guard, context, top bar, header, sidebar, status banner; Navbar hide | `components/publisher/*`, `app/publisher/layout.js`, `Navbar.jsx` |
| 3 | Overview (phase 1) and Coming soon | `app/publisher/page.js`, `app/publisher/[...rest]/page.js` |
| 4 | Categories page | `components/publisher/categories/*`, `app/publisher/categories/page.js` |
| 5 | Login redirect and Step 5 "Go to Dashboard" | `app/login/page.js`, `Step5AccountCredentials.jsx` |
| 6 | Checks: the SWC syntax check on every file, `next build` (catches the Suspense and Server/Client mistakes), then the manual pass in §8 | — |

---

## 8. Manual test pass (dev API, after the migrations are applied)

1. Logged out → `/publisher` goes to `/login?redirect=/publisher`, and after login it comes back.
2. Personal account → `/publisher` shows the "for News & Media accounts" page. `/login` still goes to `/account`.
3. News account → `/login` lands on `/publisher`. The header shows the right name, handle, type, language, follower count and status.
4. The banner shows for UNDER_REVIEW, VERIFICATION_IN_PROGRESS, ACTION_REQUIRED and REJECTED, and is hidden for APPROVED.
5. Categories:
   - The counts match the tabs.
   - Search finds a category by name, by code, by search term ("Tech") and by specialized name.
   - Sorting Z–A works.
   - Pagination works.
   - The URL survives a reload.
6. Activate, then deactivate: the toast appears, the row and the counts update, and the Active tab drops the row.
7. When a category is disabled in the OPS admin panel, the publisher no longer sees it, and acting on it in an open tab gives the 404 toast and a refetch.
8. The modals work from the keyboard (Tab stays inside, Esc closes, focus returns). Check at 1280 px, 1440 px and a mobile width.

---

## 9. Risks and open points

- **The news account's login replaces the founder's personal session** (one `pintree_access_token`). This is a known issue from onboarding. Switching accounts means logging out and in again until multi-account support exists. No change in this phase.
- **The dev API needs migrations v1_79–v1_81 and seed categories** (admin-server step 4). Without seed data the Categories page only shows its empty state. Until then, add a few categories through the OPS admin panel.
- **The cover image and "Get Verified"** have no backend flow yet, so the buttons show "Coming soon".
