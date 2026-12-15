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
## In progress
- Stage 1 complete. Item/request routes and services, plus the return reconciler, remain unimplemented as requested.
## Next
1. Await explicit instruction before starting Stage 2.