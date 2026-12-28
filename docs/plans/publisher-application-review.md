# Plan: "More details needed" and "Application declined" screens

Status: built. The "Under Review" screen (also used for Verification in Progress) was added to the same frame later; it uses `GET /v1/news-media/application` too, and its Close goes to the home page without logging out.

When an admin asks for more details or rejects a News & Media application, the publisher sees one of two new screens at `/publisher`. **"Update Information" opens a popup** showing only the details and uploads the admin asked for. The publisher never goes back to the onboarding edit steps.

## 1. APIs

| # | API | Server | Status |
|---|---|---|---|
| 1 | `GET /v1/news-media/application` | user | **New**: data for both screens and the popup |
| 2 | `POST /v1/news-media/application/response` | user | **New**: save the popup's answers and resubmit |
| 3 | `POST /v1/accounts/news-media/:id/documents` | user | Exists, reuse for the popup's file uploads |
| 4 | `PATCH /admin/media-accounts/:id/review` | admin | **Change**: accept `requestedItems[]` |
| 5 | `GET /admin/media-accounts/:id` | admin | **Change**: return the items and the publisher's answers |

Two new APIs, two changed, one reused, and one new database column. Rejecting already works on the admin side.

## 2. What already works

- Admin review accepts `ACTION_REQUIRED` (`notes` required) and `REJECTED` (`reason` required), and emails the applicant.
- Documents can be uploaded while the status is `ACTION_REQUIRED`: PDF, JPG or PNG, up to 15 MB.
- `REJECTED` is final: no edits and no further review.

## 3. What is missing

1. **Separate requested items.** The design lists them as rows; today the admin's request is one block of text.
2. **The reason and dates.** `GET /news-media/me` returns only the status, and `GET /accounts/news-media/active` leaves out rejected applications.
3. **A way to answer only what was asked.** The existing step APIs save a whole onboarding step at a time.
4. **The screens and the popup.** The website shows one generic card for every status that isn't approved.

## 4. Flow

```
Admin: Request More Details (ticks items, writes a note)
   └─► ACTION_REQUIRED ─► publisher sees the requested items
          └─► [Update Information →] opens the popup
                 └─► fills in details, picks files ─► [Submit]
                        1. each file ─► POST /accounts/news-media/:id/documents ─► documentId
                        2. answers   ─► POST /news-media/application/response
                               └─► UNDER_REVIEW, popup closes, "under review" screen shows

Admin: Reject (reason) ─► REJECTED ─► declined screen (final)
```

### 4.1 Requested items, from admin to publisher and back

**Admin picks them** in the "Request More Details" popup (coupler-admin):

```
┌──────────────────────────────────────────────────────┐
│ Request More Details                               ✕ │
│ The Daily Chronicle · PNT-NM-2026-84920              │
│                                                      │
│ Requested items *                                    │
│  [x] Organisation Registration Certificate           │
│  [x] Publication Ownership Verification              │
│  [x] Official Website Verification                   │
│  [ ] Media Authorisation or Licence                  │
│  [ ] Editorial Credential                            │
│  [ ] Organisation Details                            │
│  [ ] Founder / Owner Details                         │
│  [x] Other   [ Letter from your editor             ] │
│  + Add another                                       │
│                                                      │
│ Note to the applicant *                              │
│  [ The certificate you uploaded is not readable.   ] │
│                                                      │
│                       [ Cancel ]  [ Send Request ]   │
└──────────────────────────────────────────────────────┘
```

The admin panel requires at least one item. The API still accepts a request with notes only, so the current panel keeps working until it is updated.

**Where the same items appear next:**

| Place | What it shows |
|---|---|
| Email to the applicant | Item titles, then the note |
| Publisher screen, "Information Requested by Pintree" | One row per item title |
| "Update Information" popup | One section per item, with its details and file upload |
| Admin application details, after resubmitting | Each item with the publisher's answer and files |

## 5. The popup

```
┌──────────────────────────────────────────────────────┐
│ Update Information                                 ✕ │
│ Provide the details our verification team requested. │
│ ┌ Note from Pintree ───────────────────────────────┐ │
│ │ The certificate you uploaded is not readable.    │ │
│ └──────────────────────────────────────────────────┘ │
│                                                      │
│ 1. Organisation Registration Certificate             │
│    Registration number *     [ U22110KL2015PTC0391 ] │
│    Registration authority *  [ Registrar of Comp.. ] │
│    Date of registration      [ 12 / 04 / 2015      ] │
│    Document *  [ ⬆ Drop a file or Browse ]           │
│                PDF, JPG or PNG up to 15 MB           │
│                                                      │
│ 2. Official Website Verification                     │
│    Official website *        [ https://…           ] │
│    Supporting document       [ ⬆ Browse ]            │
│                                                      │
│                          [ Cancel ]  [ Submit ]      │
└──────────────────────────────────────────────────────┘
```

What each requested item shows. Details are filled in with the current values.

| Code | Title | Details | File | Uploaded as |
|---|---|---|---|---|
| `ORGANISATION_REGISTRATION` | Organisation Registration Certificate | Registration number*, authority*, date | Required | `ORGANISATION_REGISTRATION` |
| `OWNERSHIP_VERIFICATION` | Publication Ownership Verification | Note | Required | `OTHER` |
| `WEBSITE_VERIFICATION` | Official Website Verification | Website* | Optional | `OTHER` |
| `MEDIA_AUTHORISATION` | Media Authorisation or Licence | Regulatory reference ID | Required | `MEDIA_AUTHORISATION` |
| `EDITORIAL_CREDENTIAL` | Editorial Credential | Note | Required | `EDITORIAL_CREDENTIAL` |
| `ORGANISATION_DETAILS` | Organisation Details | Registered name*, year established | None | |
| `OWNER_DETAILS` | Founder / Owner Details | Role*, other role | None | |
| `OTHER` | Typed by the admin | Note | A note or a file is required | `OTHER` |

Behaviour:
- Files stay in the browser until Submit, so closing the popup leaves no unused documents on the application.
- If a file or the final step fails, the popup stays open with the error on that item. Trying again doesn't re-upload files that already succeeded.
- Up to 3 files per item. Old documents are kept so the reviewer can compare.
- Official email and mobile are not in the popup, because changing them needs an OTP.

## 6. Database

One nullable column on `NewsMediaApplication`:

```prisma
actionRequiredItems Json? @map("action_required_items")
// [{ id, code, title, response: { values, note, documentIds, answeredAt } | null }]
```

- Add it to `schema.prisma` in both servers. The migration goes in the user-server, as `v1_83`.
- The title is saved with each item, so changing the list later doesn't alter old requests.
- Older requests have only notes. The API returns them as one `OTHER` item titled "Additional information", so the popup still works.

## 7. API details

### 7.1 `GET /v1/news-media/application` (new)

The logged-in publication's latest application, in any status. It uses `usePublisherGuard`, not the approved-only guard. Code goes in `routes/v1/news-media/application/`.

```json
{
  "applicationId": "cm…",
  "referenceId": "PNT-NM-2026-84920",
  "status": "ACTION_REQUIRED",
  "publicationName": "The Daily Chronicle",
  "submittedAt": "2026-12-20T09:10:00.000Z",
  "reviewedAt": "2026-12-25T11:30:00.000Z",
  "actionRequired": {
    "notes": "The certificate you uploaded is not readable.",
    "items": [
      {
        "id": "itm_1",
        "code": "ORGANISATION_REGISTRATION",
        "title": "Organisation Registration Certificate",
        "documentType": "ORGANISATION_REGISTRATION",
        "documentRequired": true,
        "values": {
          "legalRegistrationNumber": "U22110KL2015PTC0391",
          "registrationAuthority": "Registrar of Companies",
          "dateOfRegistration": "2015-04-12"
        }
      }
    ]
  },
  "rejection": null
}
```

- `actionRequired` is set only for `ACTION_REQUIRED`. `rejection` (`{ "reason": "…" }`) is set only for `REJECTED`.
- The reviewer's identity is never returned.
- Errors: 401 not logged in, 403 not a News & Media account, 404 no application.

### 7.2 `POST /v1/news-media/application/response` (new)

```json
{
  "applicationId": "cm…",
  "items": [
    {
      "id": "itm_1",
      "values": {
        "legalRegistrationNumber": "U22110KL2015PTC0391",
        "registrationAuthority": "Registrar of Companies",
        "dateOfRegistration": "2015-04-12"
      },
      "documentIds": ["doc_…"]
    },
    { "id": "itm_2", "values": { "officialWebsite": "https://dailychronicle.in" }, "note": null, "documentIds": [] }
  ]
}
```

Response: `{ applicationId, referenceId, status: "UNDER_REVIEW", submittedAt }`

- Every requested item must be answered, following the table in section 5.
- Only the fields listed for that item's code can change. Any other field returns 400.
- Each document must belong to this application and be uploaded after the admin's request.
- `note` is at most 1000 characters.
- The details, the answers and the status change are saved together, and only if the status is still `ACTION_REQUIRED`.

| Error | When |
|---|---|
| 422 | An item is missing or invalid: `details: [{ field: "itm_1.documentIds", message }]`, shown on that item |
| 409 | Already resubmitted, or an admin rejected it meanwhile. The page reloads the status |
| 403 | Not this publication's application |

### 7.3 `POST /v1/accounts/news-media/:id/documents` (reuse)

Multipart with `documentType` and `file`; returns `documentId`. No server change.

The website's existing `uploadDocument()` helper must **not** be reused: when an upload fails it returns a made-up local document, as if it had worked. The popup needs its own call that reports the error.

### 7.4 `PATCH /admin/media-accounts/:id/review` (change)

```json
{
  "decision": "ACTION_REQUIRED",
  "notes": "The certificate you uploaded is not readable.",
  "requestedItems": [
    { "code": "ORGANISATION_REGISTRATION" },
    { "code": "OTHER", "title": "Letter from your editor" }
  ]
}
```

- `requestedItems` is optional, so the current admin panel keeps working. At most 10 items, with no repeated codes except `OTHER`.
- `notes` stays required. `title` is required for `OTHER` (at most 120 characters).
- `requestedItems` with any other decision returns 400.
- Each new request replaces the previous items and answers.
- The email lists the items above the note, and links to the publisher dashboard.

### 7.5 `GET /admin/media-accounts/:id` (change)

Adds `requestedItems` to the review details, with each item's `response` (values, note, documents), so the reviewer sees the answer beside the request.

## 8. Screen to data

**More details needed (`ACTION_REQUIRED`)**

| On screen | Source |
|---|---|
| Requested rows | `actionRequired.items[].title` |
| Submitted On | `submittedAt` |
| Last Updated | `reviewedAt` |
| Update Information → | Opens the popup |

**Application declined (`REJECTED`)**

| On screen | Source |
|---|---|
| Organisation | `publicationName` |
| Application Type | Fixed: "News & Media Publisher" |
| Application Submitted / Decision Date | `submittedAt` / `reviewedAt` |
| Reason for Decision | `rejection.reason` |
| Pintree Support | Link to `/support/contact` |
| Close | Logs out and goes to the home page |

## 9. Frontend work

**Website**
- `newsPublisher.js`: `fetchPublisherApplication()`, `uploadApplicationDocument()`, `submitApplicationResponse()`.
- New in `components/publisher/application/`: `ActionRequiredView.jsx`, `ApplicationDeclinedView.jsx`, `UpdateInformationModal.jsx` (built on the existing `ui/Modal`), `RequestedItemFields.jsx`, `DocumentPicker.jsx`.
- `PublisherShell.jsx`: for these two statuses, show the top bar, header and sidebar around the new view. Sidebar links are disabled until approval. Other statuses keep the current card.
- Header badge: both designs show "Under Review". Use the real status instead.

**Admin panel (coupler-admin)**
- `RequestDetailsModal.jsx`: replace the "documents requested" text box with the checklist in section 4.1. Keep the notes box.
- `MediaApplicationDetailView.jsx`: show each requested item with the publisher's answer and files.

## 10. Build order

1. Column and migration.
2. Admin-server: 7.4, 7.5 and the email.
3. User-server: 7.1 and 7.2.
4. Admin panel checklist and answers.
5. Website screens and popup.

## 11. Tests

- Review: `OTHER` without a title, repeated codes, and items on another decision return 400; a request with notes only still works.
- `GET /application`: correct block for each status; rejected applications are returned; a personal account gets 403; no reviewer identity.
- Response: a missing item, a missing required file, a field that wasn't requested, another application's document, and a document older than the request are all refused, with nothing saved.
- Two submits at once, or a submit during a rejection: one wins, the other gets 409.
- Popup: a failed upload shows an error and never counts as uploaded.

## 12. Decisions needed

1. **Can a rejected publisher apply again?** Plan: no, they contact support. Allowing it needs another API.
2. **Keep a history of every request and answer?** Plan: not now, only the latest is kept. Uploaded documents all stay. A full history needs a separate table.
