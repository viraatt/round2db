# requirements.md: CampusShare (community resource sharing)

Submission deadline: 12:00 (hard stop, form closes 12:13). Simple, fully working beats complex and incomplete.

## 1. Overview

People buy things they use once (mini drafter, calculator, books, tools, sports gear, electronics accessories). Others in the same community need them only temporarily but have no easy way to find or borrow them. CampusShare is a web app where members of any community (college, neighbourhood, apartment society, workplace) lend and borrow resources. No buying, selling, pricing or payments, by design.

## 2. Scope

**In scope:** communities, auth, item listing, browse/search/filter, borrow requests with dates, approval workflow, handover and return tracking, edge-case handling, seeded demo data.\
**Out of scope:** payments, pricing, chat, image upload (image URL field only), push/email notifications, GPS and radius search, admin dashboard. These are explained as future work, not built.

## 3. Users and communities (multi-tenant)

- One account type: a member who can both lend and borrow. `role` field exists (user | admin) so an admin feature can be added later without schema change.
- The app is NOT campus-only. A **Community** is a first-class entity with a type (college, neighbourhood, society, workplace, other), city and area. A college is just one community of type college.
- Signup collects name, email, password and city. Store the city as entered for display and also store a normalized `cityKey` (trim, collapse consecutive spaces to one, lowercase).
- A user can belong to several communities (for example a college and a locality) and has one **active community** at a time, switchable from the navbar.
- Items and requests are scoped to a community. All item and request routes require `x-community-id` and verify the user is a member of that community. Auth and communities routes work without `x-community-id`, so users can discover or join a community before setting an active community.
- Discovery shows public communities only. Private communities never appear in discovery and can only be joined with an invite code. Creating a community auto-joins the creator. A user cannot join twice.
- Why this localizes well: the community is the partition key of the whole app. Same college = same community, same neighbourhood = same community, with no special-casing.

## 4. Core user flows

1. **Onboarding:** register with name, email, password and city; log in; see public communities grouped by the selected city and sorted by popularity; then join or create a community and pick the active community. Signup city choices come from the distinct community cities. GPS and radius search are out of scope.
2. **Lending:** add item (title, category, condition, description), see it under My Items, edit it anytime, delete it only if it has no active request.
3. **Borrowing:** browse the active community with search, category and status filters, open an item, send a request with from-date, to-date and an optional message.
4. **Approval:** owner sees Incoming Requests and approves or declines. Borrower sees My Requests and can cancel.
5. **Handover:** owner marks Picked up (item becomes lent), then Returned (item becomes available again).

## 5. Functional requirements

**Must-have**

- Register, login, logout, current-user endpoint, protected routes, role middleware.
- Signup collects name, email, password and city. Normalize city keys by trimming, collapsing consecutive spaces to one, and lowercasing.
- `GET /api/communities/cities` returns distinct cities for the signup datalist.
- `GET /api/communities/discover?city=&search=&page=&limit=` returns public communities only, filtered by normalized `cityKey` and search term, and paginated. Sort by popularity descending, then name ascending.
- Popularity is computed by aggregating Requests created in the last 30 days in that community whose current status is `approved`, `picked_up`, or `returned`. Do not store a popularity counter.
- Community create, join (private communities require an invite code), list mine, and switch active.
- Item create, read, update, delete (owner only), my items.
- Browse with search, category filter, status filter and pagination, always scoped to the active community.
- Request create, approve, decline, cancel, pickup, return. Incoming and outgoing lists.
- Loading, empty and error states in the UI. Responsive layout.
- Seed script with demo users, one community, items, and requests in each state.

**Should-have (only if the core flow is fully working)**

- Overdue flag (toDate passed and still picked\_up).
- Ratings and a short review after return.
- Wanted board where members post what they need.

**Later (say it, don't build it)**

- Admin and community moderation, notifications, image upload, geo search, reputation score.

## 6. Business rules and edge cases

- A user cannot request their own item.
- A user cannot request an item that is currently lent or in the internal `returning` state.
- A user must be a member of the item's community to see it, request it or list in it. Cross-community access returns 403.
- Only the item owner can approve or decline a pending request, mark an approved request picked up, or mark a picked\_up request returned.
- Only the borrower can cancel a pending or approved request. The owner cannot revoke an approved request.
- Request dates are date-only `YYYY-MM-DD` values, stored at UTC midnight and compared in UTC. `fromDate` must be today (UTC) or later; `toDate` must be on or after `fromDate`. The inclusive calendar-day count cannot exceed 30 days.
- Ranges are inclusive on both ends. Two ranges overlap when `newFrom <= existing.toDate AND newTo >= existing.fromDate`; same-day ranges overlap, while a range ending on the 5th and one starting on the 6th are adjacent and do not overlap.
- A new request is rejected if its dates overlap an existing `approved`, `picked_up`, or internal `returning` request on the same item.
- A borrower cannot have two active (pending, approved, picked\_up, returning) requests for the same item.
- An item with an active request cannot be deleted. An item cannot be edited into a lent state by hand.
- Acceptance cases: requesting one's own item is blocked; requesting a lent item is blocked; overlapping dates are blocked; adjacent ranges are allowed; past dates, `toDate` before `fromDate`, and 31-day ranges are rejected; a second concurrent approval returns 409; a non-member receives 403.
- Invalid ObjectIds return 404 or 400, never a crash. Every list is paginated and capped (limit max 50).
- Duplicate community join, duplicate email on register, and wrong password return clear 4xx messages without leaking which part was wrong.

## 7. Data model

**Community**: name, type (college|neighbourhood|society|workplace|other), city (display), cityKey (trimmed, spaces collapsed, lowercase), area, description, visibility (public|private), inviteCode (unique), createdBy (ref User), timestamps. Indexes: `{ city: 1, area: 1 }`, `{ cityKey: 1, visibility: 1 }`, text index on name, unique `inviteCode`.

**User**: name, email (unique), passwordHash, city (display), cityKey (trimmed, spaces collapsed, lowercase), communities \[ref Community\], activeCommunity (ref Community), role (user|admin, default user), timestamps. Referenced from the user because the list is small, bounded and always read with the user.

**Item**: owner (ref User), community (ref Community, required), title, description, category (books|tools|electronics|sports|stationery|other), condition (new|good|fair), imageUrl (optional), status (available|lent|returning, default available), returningRequest (optional ref Request, set while status is `returning`), timestamps. `returning` is an internal unavailable state. Indexes: `{ community: 1, category: 1, status: 1 }`, text index on title and description, `{ owner: 1 }`.

**Request**: item (ref Item), community (ref Community), borrower (ref User), owner (ref User), fromDate, toDate, message (optional), status (pending|approved|declined|cancelled|picked\_up|returning|returned), timestamps. `returning` is an internal recovery state. Indexes: `{ borrower: 1, status: 1 }`, `{ owner: 1, status: 1 }`, `{ item: 1, status: 1 }`. Request is its own collection and is referenced, because it grows without limit. Embedding it in Item would hit document growth and size limits.

## 8. Request state machine

All transitions live in ONE map in the service layer. Anything not in the map is rejected with 409. The local standalone MongoDB deployment does not support transactions, so multi-document workflows use the conditional update and compensation sequences below.

| From | To | Who can trigger |
| --- | --- | --- |
| pending | approved | owner |
| pending | declined | owner |
| pending | cancelled | borrower |
| approved | picked\_up | owner |
| approved | cancelled | borrower |
| picked\_up | returning | owner (starts return) |
| returning | returned | service/reconciler (completes return) |

- Every transition uses `findOneAndUpdate({ _id, status: expected }, { status: next })`. If it returns null, someone else already changed it, so respond 409.
- **Approve:** conditionally change the request from `pending` to `approved`, then re-run the overlap query for the same item, excluding this request and checking other `approved`, `picked_up`, or `returning` requests. If a conflict exists, conditionally set this request from `approved` back to `pending` as an internal compensation (not a user-triggered transition), then return 409.
- **Pickup:** conditionally change the item from `available` to `lent`, then conditionally change the request from `approved` to `picked_up`. If the request update fails, conditionally revert the item from `lent` to `available`.
- **Return saga:** conditionally change the request from `picked_up` to the internal `returning` state. Then conditionally lock the item by changing `lent` to `returning` and setting `returningRequest` to this request ID. Next conditionally change the request from `returning` to `returned`; finally conditionally change the item from `returning` to `available` and clear `returningRequest`.
- An item in `returning` is unavailable and cannot be requested or picked up. The `returningRequest` reference makes the item lock recoverable and prevents another return workflow from releasing it.
- Return steps are idempotent and resumable. A startup reconciler scans requests/items in `returning` and resumes the sequence from persisted state: request `returning` + item `lent` locks the item; request `returning` + item `returning` with a matching `returningRequest` completes the request; request `returned` + item `returning` with a matching reference releases the item. On a failed step, leave the durable state intact, surface an explicit retryable error, and let reconciliation finish; do not silently mark the return complete. If a conditional update returns null, re-read state and continue only if another worker already completed that step; otherwise surface the inconsistency for repair.

## 9. API (REST)

- **Auth:** POST /api/auth/register (name, email, password, city), POST /api/auth/login, POST /api/auth/logout, GET /api/auth/me
- **Communities:** POST /api/communities, GET /api/communities/discover?city=&search=&page=&limit=, GET /api/communities/cities, GET /api/communities/mine, POST /api/communities/join, PATCH /api/communities/active
- **Items:** GET /api/items?search=&category=&status=&page=&limit=, GET /api/items/mine, GET /api/items/:id, POST /api/items, PATCH /api/items/:id, DELETE /api/items/:id
- **Requests:** POST /api/requests, GET /api/requests/incoming, GET /api/requests/outgoing, PATCH /api/requests/:id/approve, /decline, /cancel, /pickup, /return
- Auth and communities routes work without `x-community-id`. Every item and request route requires `x-community-id`; membership middleware verifies the authenticated user belongs to that community.
- Status codes: 200, 201, 400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 conflict (state or overlap), 500.

## 10. Architecture

Flow: request -> route -> middleware (auth, membership, validation) -> controller -> service -> model -> response.

```
project/
  client/
    src/ pages/ components/ context/ api/ hooks/
  server/
    config/ routes/ middleware/ controllers/ services/ models/ utils/ tests/
    server.js  .env.example
  docs/ requirements.md decisions.md progress.md
  README.md  .gitignore
```

- **routes:** URL map only, no logic.
- **middleware:** auth, role check, route-specific membership check (required on all item and request routes), validation, error handler.
- **controllers:** read the request, call a service, send the response. No business rules.
- **services:** all business rules, state machine, overlap check, tenant checks.
- **models:** Mongoose schemas and indexes only.
- **utils:** token creation, invite code generator, pagination helper.

## 11. Design principles (and where each is applied)

**SOLID**

- **S, Single responsibility:** routes map, controllers handle HTTP, services hold rules, models describe data. One file, one job.
- **O, Open/closed:** new behaviour is a new file. A new request action or a new notification channel is added without editing existing logic.
- **L, Liskov substitution:** any notifier or payment-like provider added later behaves the same behind the same interface, so callers never special-case it.
- **I, Interface segregation:** small focused services (authService, communityService, itemService, requestService) instead of one god service.
- **D, Dependency inversion:** controllers depend on services, services depend on model functions, and third parties (email, storage, payments) would sit behind our own service interface so the controller never calls an SDK directly.

**Other principles**

- Separation of concerns, DRY (shared pagination helper, shared error class), KISS (no extra libraries), fail fast (validate at the edge), least privilege (route-specific role checks and membership checks on item/request routes), secure by default (httpOnly cookie, hashed passwords, sanitized input), idempotent-safe transitions (repeating a transition returns 409, never corrupts state).

## 12. Design patterns used

- **MVC with a layered backend:** React is the view, controllers coordinate, models hold data, services hold rules.
- **Service layer:** business logic isolated from HTTP.
- **State machine (State pattern):** request lifecycle in one transition map.
- **Middleware / chain of responsibility:** route-specific middleware such as auth -> membership (on item/request routes) -> validation -> controller, each link can stop the request.
- **Singleton:** the single shared Mongo connection.
- **Multi-tenancy (shared database, shared schema):** community on every record, every query filtered by it.
- **Adapter (planned):** third parties wrapped in our own service, so swapping a provider changes one file.
- **Strategy (planned):** notification channels (in-app, email, SMS) behind one interface, chosen at runtime.
- **Observer (planned):** events like request.approved trigger listeners such as notifications.
- **Factory (light):** helper that builds the right error object or token for a given case.

## 13. Security

- Stateless JWT in an httpOnly cookie, sameSite strict, 1 day expiry, `secure` true in production.
- Passwords hashed with bcryptjs, never stored plain.
- CORS with the exact frontend origin and credentials true. Frontend axios uses withCredentials true.
- XSS: React escapes output, no dangerouslySetInnerHTML, validate and sanitize input, httpOnly cookie so scripts cannot read the token. CSRF: sameSite cookie, and state-changing routes use non-GET methods only.
- express-validator on every body and param, helmet for security headers, rate limit on login if time allows.
- Secrets only in `.env`, with `.env.example` committed. Tenant isolation enforced server-side, never trusting the client's community id; item and request routes require a community membership check.

## 14. Scalability: what is built vs what is explained

**Built:** indexes on community, category and status, pagination on every list, stateless auth, atomic conditional updates and compensations for request/item workflows, capped page size. **Explained (not built):**

- Community as the shard key, since members rarely query across communities.
- Redis cache of each community's browse list, invalidated on item change.
- Nginx reverse proxy in front of multiple stateless Node instances.
- A queue plus workers for notifications, with the Observer pattern.
- Object storage for images. A `2dsphere` geo index for nearby search. Elasticsearch if text search outgrows the Mongo text index.
- CAP view: a single Mongo primary favours consistency, and status changes use atomic updates so correctness holds even under concurrent requests.

## 15. Frontend

- Pages: Login, Register (including city selection), community discovery (public communities grouped by selected city), Join/Create Community, Browse, Item Detail, My Items, Add/Edit Item, Incoming Requests, My Requests.
- State: React Context for auth and active community. Local state elsewhere. No Redux, because the app is small.
- UI: Tailwind CSS only. Navbar with community switcher, item cards, status badges (available, lent, pending, approved), forms with inline validation errors, loading skeletons, empty states, toast messages.
- UX rules: every action shows success or a clear error, destructive actions ask for confirmation, buttons are hidden or disabled when the rule says the action is not allowed.

## 16. Non-functional requirements

- Central error-handling middleware, consistent JSON error shape `{ message }`, no stack traces to the client.
- 1 to 2 line comment above every function.
- Tests for auth and the acceptance cases in section 6 (jest and supertest).
- Small functions, one job each. No dead code.

## 17. Prepared for changing requirements

The evaluators may change requirements mid-round. The layering absorbs it:

- Ratings: add a field and one service function, no existing code rewritten.
- Admin: the role middleware already exists, add admin routes in a new file.
- Notifications: add a listener on the state transition, behind a notifier interface.
- Overdue reminders: a derived field from toDate and status.
- Item images: add an upload service behind its own interface.

## 18. Demo data and demo script (2 minutes)

- Seed: 3 users (alice, bob, carol), 1 community with an invite code, 6 items across categories, and requests in states pending, approved, picked\_up and returned. Demo logins are listed in the README.
- Script: problem in one line, then register and join a community, list an item, switch to a second account, request it, approve it, mark picked up, mark returned. Then name the pattern: "MVC with a service layer, communities as tenants, request status as a state machine."

## 19. Submission checklist

- One ZIP uploaded through the Google Form, with my assigned Student ID.
- Source code plus README with exact run steps and demo logins.
- Exclude node\_modules, dist and build folders, and `.env`. Include `server/.env.example`.
- App starts with two commands (server and client) and shows seeded data.

## 20. Timeline (deadline 12:00)

- 10:50 onboarding and communities
- 11:10 items
- 11:30 requests
- 11:40 feature freeze; no new work after this point
- 11:40 to 11:55 seed, README, `.env.example`, and ZIP
- 11:55 upload
