# Admin foundation — preview only

This branch adds a protected admin login, role checks on every write, database-backed login throttling, product create/edit, category create, and atomic stock adjustment with an inventory ledger. It does not implement customer login, orders, storefront database integration or product image uploads yet.

## Setup (use a separate Neon preview database)
1. Install Node 22.18+ and run npm install. Commit the generated package-lock.json after review.
2. Set DATABASE_URL and AUTH_SECRET in .env.local. Generate a random secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Never commit secrets.
3. On a NEW empty preview database: run npm run db:generate, inspect the generated SQL, then npm run db:migrate. Commit the reviewed migration files. For an existing database, reconcile its actual schema and migration history first; do not apply a fresh initial migration blindly. The new login_attempts table is required.
4. Create a first admin locally via `node --env-file=.env.local scripts/create-admin.mjs` after securely setting ADMIN_EMAIL and ADMIN_PASSWORD in the local process environment (ADMIN_NAME optional). Use a unique password of at least 16 characters. Do not add bootstrap credentials to Vercel or commit them. Remove the variables after the command.
5. Run npm run lint, npm run typecheck, npm run build, and npm run dev. Open /admin/login.
6. For a Vercel preview, configure preview-only DATABASE_URL and AUTH_SECRET. Do not share production customer data with previews.

## Acceptance checklist
- Unauthenticated /admin redirects to login; customer/inactive users cannot sign in.
- Invalid logins have a generic response and repeated attempts are throttled.
- Create a category, create a draft product, edit price/SKU and toggle active/featured.
- Duplicate SKU/slug fails; negative inventory fails; positive and negative adjustments produce ledger entries.
- Logout clears the browser cookie; disabling the admin or changing their password invalidates signed sessions.
- Verify preview build and mobile layout before merging.

## Remaining security work
Signed sessions expire in eight hours; logout clears this browser's cookie but does not revoke stolen copies. Add server-side session revocation, MFA, password recovery, case-insensitive unique emails, cleanup of expired throttle rows, and review trusted proxy headers before launch. Add database CHECK constraints for non-negative prices and stock and other schema invariants after inspecting existing data. Product listing is capped at 100 until pagination is added. No live migration or admin account is created by this branch.
