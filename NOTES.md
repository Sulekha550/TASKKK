# Engineering Notes

- **AI Tool Used:** Antigravity (Gemini) for monorepo scaffolding, PostgreSQL schema, Express APIs, Next.js Admin Dashboard, Expo Mobile App, and Vitest tests.
- **Bug 1 — SQL Column Shadowing & Date Casting:** `GET /services` initially joined `reviews` with `GROUP BY s.id, c.id` and `b.booking_date::text`, which shadowed `s.id`/`s.name` and threw `CastError` in `pg-mem` tests (caught via `POST /bookings` returning `404 Service not found`). Fixed by aggregating reviews in a `LEFT JOIN` subquery and removing `::text` casts on `booking_date`.
- **Bug 2 — TypeScript Traversing Outside Monorepo:** `next build` and `tsc --noEmit` failed looking for `@types/babel__core` and `@types/express` in an unrelated parent `node_modules` folder. Fixed by adding `"typeRoots": ["./node_modules/@types"]` to `admin/tsconfig.json` and `mobile/tsconfig.json`.
