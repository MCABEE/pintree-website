# Admin: News Categories (Pintree OPS): Implementation Plan

Scope: the **Pintree OPS → News & Media → News Categories** page, where Pintree's admins create and maintain the master news category library. Publishers can only switch these categories on or off for their own publication (see [news-publisher-dashboard.md](news-publisher-dashboard.md)).

Three repos are involved, in this order:

| # | Repo | What changes |
|---|---|---|
| 1 | `pintree-user-server` | **Owns the database schema and migrations.** Add the tables and the `NEWS_AND_MEDIA` access section here, migrate, then run `pnpm schema:sync`, which copies the schema into the admin server |
| 2 | `pintree-admin-server` | New `admin/news-categories` route module (CRUD, status, search) |
| 3 | `coupler-admin-2.0` (OPS admin panel) | New sidebar group, page, modals and API client |

Status: proposal. Items marked **[Decide]** need an answer.

---

## 1. What the design contains

The source is the "Pintree OPS – News Categories" HTML mock.

**Page:** breadcrumb "News & Media / News Categories", the title, the description "Manage news categories, specialized classifications and alternative search terms used across Pintree", and an **Add Category** button.

**Toolbar:**
- Search: "Search by category name, specialized category or alternative search term…", with a clear (×) button.
- Status select: All Statuses / Active / Inactive.
- **Clear Filters** button.
- Result count ("3 categories found") and applied-filter tags, e.g. "Status: Active ×".

**Category card** (one per category):
- Name, status badge (Active / Inactive), and buttons: **Edit**, plus **Disable** when active or **Enable** when inactive.
- Description.
- **Specialized Categories** as chips (all of them).
- **Alternative Search Terms** as italic chips.

**Pagination:** "Showing 1–4 of 24 categories", rows per page 5 / 10 / 25, Previous / page numbers / Next.

**Disable confirmation modal:** title "Disable "<name>"?" and the text "Existing news articles will retain their current category assignment. However, this category will no longer be available for new article publishing." Buttons: Cancel, **Confirm Disable**. **Enable has no confirmation**; it applies straight away.

**Add / Edit modal.** The pasted HTML contains two versions of this modal; the second (chip-based) one overrides the first, so it's the one to build:
- **Category Name** (required) and **Description** (required). Save stays disabled until both are filled.
- **Specialized Categories:** a text input plus an Add button (Enter also adds). Chips are removable, and duplicates are ignored case-insensitively.
- **Alternative Search Keywords:** the same chip input.
- Footer: "Status: Active by default", Cancel, **Save Category**.

**Not part of the feature** (decoration in the mock; keep the existing admin layout instead): the "Cluster Alpha-01" badge, "Node v4.18" panel, "Deploy Quick Action", the "Live catalog sync" pill, the gateway/version footer and the "SOC-2" footer links. The other News & Media sidebar items (Media Applications, Approved Media, Media & Content Reports, Restricted Accounts, Media Appeals) are separate features; add each one to the menu only when it's built.

### Gaps between the admin and publisher designs

1. **Category code.** The publisher screens show a code such as `CAT-010`, but the admin design has none. Proposal: the server generates it on create (`CAT-001`, `CAT-002`, …), it can never be edited, and the admin card shows it next to the name. **[Decide]**
2. **Delete.** The design has no delete, only Disable. Proposal: no hard delete; Disable is the only way to retire a category. Keep a soft-delete endpoint only for categories that have never been used, and leave it out of the UI for now. **[Decide]**
3. **Default status filter.** The mock opens with "Active" selected, but "All Statuses" is the usual default. **[Decide]**
4. **Counts.** The publisher design shows "45 categories / 186 specialized", while the admin mock shows "24". Both are mock data; the real numbers come from the database.

---

## 2. Rules

| Rule | Detail |
|---|---|
| Who | Admin-server routes use `fastify.authenticate` and `fastify.authorize(['ADMIN'])` (same as `interest-categories`). In the panel, the menu group needs the access section `NEWS_AND_MEDIA` (full-access admins see it anyway) |
| Name | Required, 2–120 characters after trimming, unique case-insensitively among non-deleted categories. A duplicate returns **409** "A category with this name already exists" |
| Description | Required, 10–1000 characters |
| Specialized categories | Optional. Each 2–120 characters, trimmed, unique per category (case-insensitive), at most 30 per category. **[Decide]** the cap |
| Alternative search terms | Optional. Each 1–60 characters, trimmed, de-duplicated case-insensitively, at most 30 per category |
| New category | `isActive = true` ("Active by default"); the code is generated |
| Disable (global) | `isActive = false`. Effect on publishers: the category disappears from their Category Library, the post composer and Create Series. **Existing posts and series keep it** and still display its name. A publisher's own on/off choice is kept, so re-enabling restores it for every publisher who had it on |
| Enable | `isActive = true`, with no confirmation (matches the design) |
| Removing a specialized category during Edit | Soft delete (`deletedAt`). Posts that used it keep showing its name, but it can't be picked for new posts |
| Renaming a specialized category | The frontend keeps each existing chip's `id`, so the server can rename the row in place instead of deleting it and creating a new one. Posts then follow the new name |
| Search | Case-insensitive "contains" match on the category name, any specialized category name, or any search term (one query with `OR` + `some`) |

---

## 3. pintree-user-server (schema owner)

The schema and migration must be done here first: the admin server refuses to run migrations and only receives a copy of the schema through `pnpm schema:sync`.

### 3.1 Models

These replace the category models in the publisher plan §3.1. The only change there: search terms move from a `String[]` column to their own table, because Prisma can't do a partial, case-insensitive match on items of a `String[]` (only exact `has`), and the admin search needs "contains".

```prisma
model NewsMasterCategory {
  id          String    @id @default(cuid())
  code        String    @unique @db.VarChar(20)     // "CAT-010", server-generated
  name        String    @db.VarChar(120)
  description String    @db.VarChar(1000)
  isActive    Boolean   @default(true) @map("is_active")
  sortOrder   Int       @default(0) @map("sort_order")
  createdById String?   @map("created_by_id")       // ops member id (audit)
  updatedById String?   @map("updated_by_id")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")
  deletedAt   DateTime? @map("deleted_at")

  specializedCategories NewsSpecializedCategory[]
  searchTerms           NewsCategorySearchTerm[]
  publisherCategories   PublisherNewsCategory[]   // publisher plan
  series                NewsSeries[]              // publisher plan
  newsPosts             NewsPost[]                // publisher plan

  @@index([name])
  @@index([isActive, deletedAt])
  @@map("news_master_categories")
}

model NewsSpecializedCategory {
  id         String    @id @default(cuid())
  categoryId String    @map("category_id")
  name       String    @db.VarChar(120)
  sortOrder  Int       @default(0) @map("sort_order")
  createdAt  DateTime  @default(now()) @map("created_at")
  updatedAt  DateTime  @updatedAt @map("updated_at")
  deletedAt  DateTime? @map("deleted_at")

  category  NewsMasterCategory @relation(fields: [categoryId], references: [id], onDelete: Cascade)
  newsPosts NewsPost[]                                  // publisher plan

  @@index([categoryId, deletedAt])
  @@index([name])
  @@map("news_specialized_categories")
}

model NewsCategorySearchTerm {
  id         String   @id @default(cuid())
  categoryId String   @map("category_id")
  term       String   @db.VarChar(60)
  createdAt  DateTime @default(now()) @map("created_at")

  category NewsMasterCategory @relation(fields: [categoryId], references: [id], onDelete: Cascade)

  @@index([categoryId])
  @@index([term])
  @@map("news_category_search_terms")
}
```

**Uniqueness:** Prisma can't express "unique, case-insensitive, among non-deleted rows". Add partial unique indexes by hand in the migration SQL:

```sql
CREATE UNIQUE INDEX news_master_categories_name_active_uq
  ON news_master_categories (lower(name)) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX news_specialized_categories_name_uq
  ON news_specialized_categories (category_id, lower(name)) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX news_category_search_terms_uq
  ON news_category_search_terms (category_id, lower(term));
```

**Access section:** add `NEWS_AND_MEDIA` to `enum OpsAccessSection`. Today it holds only `USER_ACCOUNTS`, `COMMUNITIES`, `MODERATION_AND_FLAGS` and `DATA_MANAGER`. Check whether `WEBSITE_DATA` and `SUPPORT`, which the panel menu already uses, should be added at the same time. **[Decide]**

### 3.2 Steps

1. Add the models and enum value to `prisma/schema.prisma`.
2. `pnpm migrate:local:dev` with a name such as `news_master_categories`, then add the partial-index SQL above to the generated migration.
3. `pnpm schema:sync`, which writes the schema into `../pintree-admin-server` and `../regional_data_management`. Commit in each repo (the admin server already has the "chore: sync schema" commit pattern).
4. Deploy the migration to dev (`migrate:dev:deploy`) before the admin-server work is tested against dev.

---

## 4. pintree-admin-server: APIs

New module `src/routes/v1/admin/news-categories/`, with `controller.ts`, `dto.ts` (Zod), `schema.ts` (Swagger/JSON schema), `service.ts` and `index.ts`. Copy the structure of `admin/interest-categories`, and add a repository in `src/infrastructure/repositories/`. Register the module next to the other admin routes. Responses use the standard `ResponseHandler` envelope `{ status, code, message, data }`.

### 4.1 Endpoints

| Method and path | Purpose | Body / query | Response `data` |
|---|---|---|---|
| `GET /v1/admin/news-categories` | Card list | `search?`, `isActive?` (true/false; omit for all), `page=1`, `limit=10` (5/10/25, max 100), `sort=name_asc` (default) | `{ newsCategories: [Category], total, page, limit, totalPages }` |
| `GET /v1/admin/news-categories/counts` | Optional: counts per status for the filter (media-accounts has the same `/counts` pattern) | none | `{ all, active, inactive }` |
| `GET /v1/admin/news-categories/:id` | Load the Edit modal | none | `Category` |
| `POST /v1/admin/news-categories` | Add Category | `{ name, description, specializedCategories: [{ name }], searchTerms: [string] }` | `Category` (201). 409 on a duplicate name |
| `PUT /v1/admin/news-categories/:id` | Edit (full replace of both lists) | `{ name, description, specializedCategories: [{ id?, name }], searchTerms: [string] }` | `Category`. 409 on a duplicate name, 404 if not found |
| `PATCH /v1/admin/news-categories/:id/status` | Disable / Enable | `{ isActive: boolean }` | `Category` |

`Category` shape:

```json
{
  "id": "cm…",
  "code": "CAT-010",
  "name": "Technology & Digital Innovation",
  "description": "Comprehensive coverage of …",
  "isActive": true,
  "specializedCategories": [{ "id": "cm…", "name": "AI & Machine Learning" }],
  "searchTerms": ["Tech", "High-Tech", "IT"],
  "usage": { "activePublishers": 12, "posts": 342 },
  "createdAt": "…",
  "updatedAt": "…"
}
```

`usage` is optional. The design doesn't show it, but the Disable modal could use it ("Used by 12 publishers and 342 posts"). It can return zeros until the publisher tables are in use. **[Decide]**

### 4.2 Service logic

- **Create:** in one transaction, generate the next code, insert the category, then insert the specialized categories and search terms with cleaned, de-duplicated values.
  - Code generation: `CAT-` plus the next number, zero-padded to 3 digits. Read the current max code inside the transaction; on a unique conflict, retry once. A Postgres sequence is the more robust alternative.
- **Update (PUT):** one transaction.
  - Update name and description.
  - **Specialized categories:** items with an `id` are renamed if the name changed. Items without an `id` are inserted. Existing rows whose ids are missing from the payload are soft-deleted (`deletedAt = now()`). If a "new" item's name matches a soft-deleted row, restore that row instead of inserting.
  - **Search terms:** replace the whole set (delete all, insert the new list); nothing references them.
  - Set `updatedById` from the admin's session.
- **Status:** set `isActive`. No cascade; publisher-side queries filter on `isActive`.
- **List search:**
  `where: { deletedAt: null, isActive?, OR: [ { name: { contains: q, mode: 'insensitive' } }, { specializedCategories: { some: { deletedAt: null, name: { contains: q, mode: 'insensitive' } } } }, { searchTerms: { some: { term: { contains: q, mode: 'insensitive' } } } } ] }`
  Include non-deleted specialized categories (ordered by `sortOrder`, then `name`) and the search terms.
- **Errors:** map the Postgres unique violation (`P2002`, or the raw `23505` from the partial index) to **409**.

### 4.3 Seed data

The real library (the publisher design shows 45 categories and 186 specialized categories) has to come from the product/content team. Add `prisma/seeds/news-categories.ts` in user-server, which owns seeds, reading a JSON file `{ name, description, specialized[], searchTerms[] }[]`. Until that list exists, admins can enter categories through the new page. **[Decide]** Who provides the list.

### 4.4 Tests

Unit tests for the DTOs: trimming, de-duplication, length limits, caps. Integration tests for:
- create, plus a duplicate name in a different case → 409;
- edit that renames, adds and removes specialized categories (the removed one is soft-deleted, and a re-added one is restored);
- the status toggle;
- search matching on each of the three fields.

---

## 5. coupler-admin-2.0 (OPS admin panel)

The stack is already in place: Next 16, Tailwind 4, axios through `src/lib/api/axios-instance.js` (handles token refresh), zustand, and `react-icons/md`.

### 5.1 Files

| File | Change |
|---|---|
| `src/lib/Menu.js` | New group `{ name: "News & Media", accessSection: "NEWS_AND_MEDIA", hasSubmenu: true, submenus: [{ id: "News Categories", name: "News Categories", link: "/admin/news-media/categories", matchPaths: ["/admin/news-media/categories"] }] }` |
| `src/components/Sidebar.js` | Add `"News & Media": MdOutlineNewspaper` and `"News Categories": MdOutlineCategory` to the icon maps |
| `src/lib/api/news-categories-api.js` | **New.** Same shape as `interest-categories-api.js`: `fetchNewsCategoriesPage({ page, limit, search, isActive })`, `fetchNewsCategoryById(id)`, `createNewsCategory(payload)`, `updateNewsCategory(id, payload)`, `setNewsCategoryStatus(id, isActive)`, plus `mapNewsCategoryRow` / `normalizeNewsCategoriesList`. Clean chip lists the same way `cleanKeywords` does (trim, de-duplicate, cap) |
| `src/app/admin/news-media/categories/page.js` | **New.** Renders `<NewsCategoriesView />` |
| `src/components/news-media/NewsCategoriesView.jsx` | **New.** Header, toolbar, list, pagination and all page state |
| `src/components/news-media/NewsCategoryCard.jsx` | **New.** One card (name, code, badge, Edit, Disable/Enable, description, both chip groups) |
| `src/components/news-media/NewsCategoryEditorModal.jsx` | **New.** Add/Edit modal with two `ChipInput`s. Keeps chip ids on edit |
| `src/components/news-media/DisableNewsCategoryModal.jsx` | **New.** Confirmation dialog |
| `src/components/news-media/ChipInput.jsx` | **New** (or reuse a chip input already in the panel): input, Add button, Enter key, removable chips, case-insensitive de-duplication, max count |

Pagination, toasts and empty states: reuse whatever `InterestsDataView.jsx` and the Newsroom list already use, so the page matches the rest of the panel instead of the mock's own styles.

### 5.2 Page behaviour

- **Loading:** on mount and whenever search, status, page or limit changes, call `fetchNewsCategoriesPage`. Search is debounced by 300 ms, and changing a filter resets to page 1. Show a skeleton while loading, an empty state when nothing matches ("No categories match your filters" plus Clear Filters), and an error state with Retry.
- **Result count:** "{total} categories found" comes from the server's `total`, not from the rows shown.
- **Applied filter tags:** a "Status: Active ×" tag when a status is chosen; × resets it to All. **Clear Filters** resets both search and status.
- **Add:** opens an empty modal. Save is disabled until name and description are valid. On save, `createNewsCategory`, then close, show a "Category added" toast, and refetch the current page. A 409 shows inline under the name field.
- **Edit:** opens the modal with `fetchNewsCategoryById` (fresh data, chip ids kept). On save, `updateNewsCategory`, then close, show a toast and update that card in place.
- **Disable:** confirmation modal, then `setNewsCategoryStatus(id, false)`, then update the card and show a toast. If the status filter would now hide the card, refetch.
- **Enable:** no modal; call `setNewsCategoryStatus(id, true)` straight away, with the button in a loading state.
- **Pagination:** rows per page 5 / 10 / 25; keep `page` and `limit` in the URL query so a refresh keeps the view (the panel already keeps the active tab on refresh this way; see commit `c4521da`).
- **Accessibility:** modals trap focus, close on Esc and on a backdrop click, and return focus to the button that opened them.

---

## 6. Order of work and checks

| Step | Repo | Done when |
|---|---|---|
| 1 | user-server | Migration applied on local and dev; `schema:sync` committed in admin-server (and regional_data_management) |
| 2 | admin-server | All endpoints in §4.1 pass their tests and show in Swagger; a manual check with an admin token on dev works |
| 3 | coupler-admin-2.0 | An admin with `NEWS_AND_MEDIA` access (and a full-access admin) can add, edit, disable, enable and search categories on dev; an admin without the section doesn't see the menu |
| 4 | user-server | Publisher endpoints (publisher plan §4.2 "Categories") read this data and filter on `isActive` and `deletedAt` |

---

## 7. Open decisions

1. Generated `CAT-xxx` code, and whether to show it on the admin card.
2. No delete (Disable only), or soft delete for categories that were never used.
3. Default status filter: All or Active.
4. Caps on specialized categories and search terms per category (proposed: 30 each).
5. Whether to show `usage` (active publishers and posts) in the Disable modal.
6. Who supplies the initial 45-category / 186-specialized list.
7. Whether to add `WEBSITE_DATA` and `SUPPORT` to `OpsAccessSection` together with `NEWS_AND_MEDIA`.
