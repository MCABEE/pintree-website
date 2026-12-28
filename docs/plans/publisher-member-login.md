# Publisher member login: who is using the news account

Status: steps 1 (schema and founder script) and 2 (member login APIs) are written on user-server `pin-125`, and step 3 (website picker, code screen, Switch member) on website `PW-19`. Nothing is applied to a shared database yet. Step 4 (who did what) is on user-server `pin-126`. The step 5 APIs (Page Roles) are there too, and the Page Roles screen is on website `PW-19`; the app invitation screen is not built. The Activity Log (step 7) has its API on user-server and its screen on website `PW-19`. Step 6 and the admin panel part of step 7 are not built.

## 1. Goal

A news account has one shared email and password. After logging in, the person picks their own name from the publication's members and confirms with a code sent to **their personal Pintree app**. From then on Pintree knows who is using the account and who created, changed or published each post.

## 2. Flow

```
1. Log in with the news account (email + password, the existing login)
2. "Who is using this account?"
      ( ) Member 1 · Owner
      ( ) Member 2 · Editor
3. Click a name -> a code goes to that person's personal Pintree app
      "482913 is your code to use The Daily Chronicle. Valid for 5 minutes."
4. Enter the 6 digits -> the dashboard opens as that person
5. Everything they do is recorded in their name
```

- The step is asked again after every password login, even in the same browser, because browsers are shared.
- "Switch member" in the top bar goes back to step 2 without logging out.
- It applies to **approved** publications only. Before approval there is no team yet, so the application screens keep working after the normal login.

## 3. What exists and what is missing

| Need | Today |
|---|---|
| Owner | `NewsMediaApplication.founderUserId`, the personal account connected in onboarding step 2, with `ownerRole` |
| Other members and roles | Missing. "Page Roles" is only a "Coming soon" menu item |
| Notification to the app | Exists: in-app list, realtime and push. The server writes the title and text |
| Code rules (6 digits, 5 minutes, 5 attempts, 30 s resend) | Exist in `OtpService`, but for email/SMS only |
| One session per login | Exists: `UserDeviceSession`, and the token carries its `sessionId` |
| Who made a post | Missing. `NewsPost` stores only the news account |

## 4. Roles

| Role | Posts and series | Publish and schedule | Manage members | Transfer ownership |
|---|---|---|---|---|
| OWNER (exactly one) | Yes | Yes | Yes | Yes |
| ADMIN | Yes | Yes | Yes, except the owner | No |
| EDITOR | Yes | Yes | No | No |

These are dashboard permissions. `ownerRole` from onboarding (Founder, Managing Director and so on) gives no permissions. Page Roles offers the same onboarding list as "Role in the organisation", saved as its label in `title` (or the typed text for Other), next to "Access" (Admin or Editor).

## 5. Schema (migration v1_84, user-server)

**`NewsPublisherMember`**: `id`, `publisherUserId`, `memberUserId` (personal account), `name`, `role`, `title`, `status` (INVITED, ACTIVE, DECLINED, REMOVED), `invitedById`, `invitedAt`, `joinedAt`, `removedAt`. `name` is a copy, so posts keep their author even if that person deletes their Pintree account. Unique on `(publisherUserId, memberUserId)`; a removed member is reactivated, not duplicated. A partial unique index allows only one active OWNER per publication.

**`NewsMemberLoginChallenge`**: `id`, `memberId`, `sessionId`, `codeHash`, `attempts`, `expiresAt`, `resendAfter`, `consumedAt`, `declinedAt`.

**`UserDeviceSession`**: add `newsMemberId` and `newsMemberVerifiedAt`. Both are null until the code is confirmed.

**`NewsPost`**: add `createdByMemberId`, `updatedByMemberId`, `publishedByMemberId` (for a scheduled post, the person who scheduled it). **`NewsSeries`** and **`NewsMediaAsset`**: add `createdByMemberId`.

**`NewsPublisherActivity`**: `id`, `publisherUserId`, `memberId`, `action` (LOGIN, POST_CREATED, POST_UPDATED, POST_PUBLISHED, POST_SCHEDULED, POST_DELETED, MEMBER_INVITED, ROLE_CHANGED, MEMBER_REMOVED and so on), `entityId`, `details`, `sessionId`, `createdAt`.

**`NotificationType`**: add `NEWS_LOGIN_CODE` and `NEWS_MEMBER_INVITED`.

Existing publications: `pnpm backfill:news-owners:local` (or `:dev`) lists what it would do, and `--apply` saves the recorded founder as OWNER. Publications without a usable founder are listed as NEEDS AN OWNER for manual handling.

Publications approved after the script has run also need an owner. Step 2 creates it from the founder the first time the member list is opened.

**Release order:** apply v1_84 before releasing any server built with this schema. It adds columns to `user_device_sessions`, so a newer server on an older database would fail for every login, not only news accounts.

## 6. APIs (user-server, `/v1/news-media`)

### Login step
| API | Purpose |
|---|---|
| `GET /me` (extend) | Add `activeMember: { id, name, photoUrl, role, title } \| null` and `memberRequired` |
| `GET /member-login/options` | Active members: `id`, `name`, `photoUrl`, `role`, `title`. No email or phone |
| `POST /member-login/challenges` `{ memberId }` | Send the code. Returns `{ challengeId, expiresInSeconds, resendCooldownSeconds }` |
| `POST /member-login/challenges/:id/verify` `{ code }` | Tie the member to this session. Returns `{ activeMember }` |
| `DELETE /member-login` | Switch member: clears it from this session |

### Page Roles
| API | Who |
|---|---|
| `GET /members` | Any member. Returns `{ members, permissions: { manageMembers, transferOwnership } }` |
| `POST /members` `{ handle, role, title? }` | Owner, Admin. Sends an invitation |
| `PATCH /members/:id` `{ role?, title? }` | Owner, Admin. The owner's title: only the owner |
| `DELETE /members/:id` | Owner, Admin; any other member for themselves (leave). Also ends that person's dashboard sessions |
| `POST /members/:id/transfer-ownership` | Owner. The previous owner becomes an Admin |

All of these return 403 `MEMBER_REQUIRED` until someone is confirmed for the login. Invitations: at most 3 a day to one person and 30 a day per publication (429).

### In the member's personal account (Pintree app)
| API | Purpose |
|---|---|
| `GET /v1/news-media/memberships` (built) | Invitations and publications they belong to |
| `POST /v1/news-media/memberships/:id/accept`, `/decline` (built) | Answer an invitation. `:id` is the `entityId` of the `NEWS_MEMBER_INVITED` notification |
| `POST /v1/news-media/member-login/challenges/:id/decline` (built) | "This wasn't me": cancels the code, removes the member from the session if that code was already used, and tells the owner. Returns `{ sessionEnded }` |

### Activity
`GET /activity?memberId=&type=&cursor=&limit=` for the Activity Log page, newest first. `type`: LOGINS, POSTS, SERIES, CATEGORIES, MEDIA or MEMBERS. Returns `{ items, nextCursor, scope, people }`; send `nextCursor` as `cursor` for older entries. The owner and admins see everyone; Editors see only their own activity (`scope: OWN`). 403 `MEMBER_REQUIRED` until someone is confirmed. Post responses now have `createdBy`, `updatedBy` and `publishedBy`, and series have `createdBy`, each `{ id, name }` or null.

### Access check
`useApprovedPublisherGuard` also requires an active member on the session and returns 403 `MEMBER_REQUIRED` otherwise. This must be on the server: a website-only step could be skipped by calling the API directly. Tokens without a `sessionId` are refused.

## 7. Security rules

- Only the hash of the code is stored with the challenge. The notification needs the readable code, so it is removed from the notification when it is used, replaced or declined. An expired code is no longer shown.
- The code works only for the session that asked for it.
- A code lasts 5 minutes and allows 5 attempts. A new one can be sent after 30 seconds, up to 10 an hour per member and 30 an hour per news account. A 429 carries `retryAfterSeconds` in its details.
- The notification is CRITICAL priority, so switched-off categories don't hide it. If the person turned push off, it still appears in the app's notification list.
- It is sent without an `actorId`. Otherwise it would be dropped for a member who has blocked the news account.
- Every password login clears the session's member. `establishSession` reuses the row for the same `deviceId`, so without this the next person would continue as the previous one.
- Onboarding used to send the fixed `deviceId` `dev-web-01` from every browser, so different computers would share one session. Fixed in step 3: it uses `getDeviceInfo()` like the login page.

## 8. Screens

**Website:** "Who is using this account?", code entry (resend timer, wrong code, expired), the active member and "Switch member" in the top bar, Page Roles, Activity Log, and "Created by / Published by" on posts.

**Pintree app:** the code can be read in the existing notification list. Accepting an invitation and "This wasn't me" need new app screens. The app team must confirm that older app versions can handle an unknown notification type.

**Admin panel (later):** see a publication's members and activity, and replace an owner who lost access.

## 9. Build order

1. Schema, and the script that adds founders as owners.
2. Member login APIs and the notification. **Written.**
3. Website picker, code screen and top bar. **Written:** `src/components/publisher/member-login/`. It appears only when `/me` returns `memberRequired: true`, so the website can go live before or after the server.
4. Record the member on posts, series and media, plus the activity log. **Written** on user-server `pin-126`: every change and its activity row are saved together. A scheduled post goes out in the name of the person who scheduled it. A save that changes nothing isn't logged. Without a confirmed member the change is saved with no name, until step 6 blocks it.
5. Page Roles APIs and screen, with app invitations. **APIs written** on user-server `pin-126`; the **screen is written** on website `PW-19`. The app still needs its accept/decline screen.
6. Switch on the server access check. Do this only after steps 1 to 3 are live and every approved publication has an owner; otherwise publishers are locked out.
7. Activity Log screen (**written**, API and website) and admin panel support (not built).

After steps 1 to 4 it already works for the owner alone. Step 5 adds the rest of the team.

## 10. Decisions

| # | Question | Recommendation |
|---|---|---|
| 1 | Roles | Owner, Admin, Editor |
| 2 | How often to ask for the code | After every password login; no "remember me" at first |
| 3 | Can members be added without accepting? | No, they accept in their own app |
| 4 | Owner can't open the app | Pintree support replaces the owner after checking. No email code to the news account: anyone sharing it could pick any name |
| 5 | Show the author publicly on a post? | No, only inside the dashboard |
| 6 | Can Editors publish directly? | Yes at first; an approval step can come later |
