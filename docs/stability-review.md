# Commerce stability — preview verification
Based on recovered commit eb192b13589da6e3f690d1b20f2e295f168f3bbd. This change uses the existing 19-table SQL schema; no migration or production database update is required.
 
## Changes
- Check auth configuration before account insertion; prevent silent bcrypt truncation on new accounts (72 UTF-8 bytes); explicitly restrict JWT verification to HS256.
- Reject cross-site browser mutations and compare full origins.
- Reuse checkout keys while the checkout page remains mounted, serialize concurrent retries in PostgreSQL, check order ownership/email/payment method on replay, and do not resend confirmation email on replay. Guest retries use a random request key plus matching email; a lost page/reload is not covered. If a bank receipt token was lost, contact support; it is not reissued automatically.
- Return generic unexpected checkout/quote errors instead of database messages; rate-limit quotes.
- Payment settings use dropdowns and are validated before an atomic save. Existing cents units remain unchanged.
- Media upload limit is 4 MB at browser and server. Blob token still required.
- Health endpoint checks auth configuration and presence of the 19 tables, not column compatibility or full functionality.
 
## Preview checklist (do not use the production database)
1. In a fresh isolated Neon test database, run the recovered db/schema.sql; set DATABASE_URL and a different random AUTH_SECRET in preview scope only.
2. Set NEXT_PUBLIC_SITE_URL to the intended preview origin if needed; no production credentials or live customer data.
3. Run npm install, npm run lint (TypeScript), npm run build; commit reviewed lockfile later.
4. Open /api/health; expect 200 with required_tables_present. Test registration, login, logout, invalid passwords, long Unicode registration password, customer denial at /admin, staff restrictions.
5. Create temporary test product and stock; place COD order; verify exact totals and decrement; replay identical checkout request and verify same order number, one stock movement and no duplicate email. Test out-of-stock, invalid coupon, and invalid request errors.
6. Test payment dropdowns, invalid shipping settings (no partial writes), image upload with preview-only Blob token, bank transfer and receipt storage if enabled.
7. Verify desktop/mobile, checkout and order status changes, then compare recovered source to current live deployment before promoting.
 
## Remaining work
No build, runtime, database or browser test executed here. Forgot-password flow, session revocation/MFA, dependency lockfile, full schema checks, upload race cleanup, comprehensive authorization and security review, production release and full source parity remain pending. Existing admin PR based on the unrelated rebuild should not be merged.

## Public image storage (OIDC)
Connect a public Vercel Blob store with prefix BLOB and OIDC enabled; Vercel supplies BLOB_STORE_ID and runtime identity. Public uploads use SDK automatic authentication unless BLOB_PUBLIC_READ_WRITE_TOKEN is explicitly set. Keep the default BLOB_STORE_ID pointing to public storage, never a private receipt store. Private receipt endpoints still require their separate explicit token. Test a small non-sensitive image in preview before release; production and preview currently share the connected public store, so use disposable test images and never delete existing assets. No runtime test performed here.
