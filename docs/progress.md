# progress.md
Deadline: submit by 12:00.
## Done
- Research, requirements, schema
- Reviewed the project docs for requirement conflicts and gaps.
- Recorded the signup city and public community discovery rules, including the 30-day popularity aggregation and tie-break.
- Recorded route membership scope, request cancellation permissions, race-handling sequences, UTC date rules, and acceptance cases.
- Documented a durable return saga, internal item lock, and restart reconciliation for interrupted returns; no code implemented.
- Updated the implementation timeline and set feature freeze at 11:40.
- Implemented Stage 1: server models, auth, community routes, middleware exports, onboarding UI, and protected Home placeholder.
- Verified six Jest/Supertest tests, client production build, Mongoose schema indexes, and live MongoDB HTTP flows including popularity aggregation.
- Browser-tested signup/login, discovery, community creation, private invite joining, session persistence, and logout.
- Production dependency audits are clean; 20 moderate advisories remain in the server development dependency tree.
- Implemented Stage 2 (items and browse): `itemService`, `itemController`, `itemRoutes` (`/api/items`, `auth` + `requireMembership`), Browse, Item Detail (no request button yet), My Items, Add/Edit Item form with inline validation, and Navbar links.
- Verified `client` Tailwind + Vite production build (`generated.css` regenerated).
- Implemented Stage 3 (request flow): `requestService`, `requestController`, `requestRoutes` (`/api/requests`, `auth` + `requireMembership`), single transition map with conditional `findOneAndUpdate`, UTC date/overlap checks, Item Detail request form, Incoming Requests, My Requests, status badges, and toast notifications.
- Documented deferred return saga / reconciler simplification in `docs/decisions.md`.
- Updated Stage 3 for date-based availability (lent items bookable for later dates, overdue `effectiveTo` overlap), physical pickup conflict message, edit blocking while lent, owner `activeLoan` visibility with overdue badge, and `bookedRanges` display + client-side overlap validation.
- Added `nextFreeFrom` / `Available now` availability labels, secondary `Lent` badge, `GET /api/requests/counts` with 30s client polling for Navbar badges (`requestsSeenAt` in `localStorage`), and red dot on overdue badges.
## In progress
- Stage 3 complete (return simplified to two conditional steps as instructed).
## Next
1. Browser-check Stage 3 flows (own item blocked, overlap blocked, adjacent dates allowed, full request-to-returned lifecycle), then prepare seed data and final packaging.