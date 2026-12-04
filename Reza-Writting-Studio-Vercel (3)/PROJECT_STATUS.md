# REZA WRITTING STUDIO — feature implementation and verification status

This package now includes the requested feature modules as usable application code, subject to provider configuration and deployment verification. It is not certified or production-audited.

## Added in this update

### Payment and subscription lifecycle
- SSLCommerz hosted BDT checkout session creation.
- Server-to-server transaction validation on browser callback and IPN; amount/currency/transaction matching before entitlement activation.
- PRO entitlement activation for 30 days, duplicate callback protection, daily expiry/downgrade job and expiry-day renewal reminder email.
- Prisma Subscription model and migration; Vercel Cron configuration.
- Recurring auto-debit is not enabled: this adapter supports one-time hosted checkout with automatic entitlement activation/expiry. Auto-charging a stored payment instrument requires provider-approved tokenized recurring/mandate credentials and integration.

### Rich text and pagination
- Tiptap editor: bold, italic, underline, headings, bullet list, alignment, undo/redo.
- A4/Letter multi-column page-flow preview, estimated page count, local browser autosave, HTML/DOCX/EPUB export and print-to-PDF.
- Browser print is authoritative; pagination estimate is not a fixed-layout publishing engine.

### Design canvas
- Drag/reposition elements, add text/shape/image URL, layer reorder/delete, property inspector (X/Y/width/height/font/color/background) and HTML export.
- Lightweight canvas, not a full vector-design suite.

### EPUB
- EPUB.js reader with paginated rendering, previous/next and arrow-key navigation.

### PDF
- PDF.js page rendering and navigation.
- Add text, highlight and rectangle overlays and export with pdf-lib; text overlays are rasterized to preserve Bengali/Arabic glyphs.
- Existing PDF text is not modified or removed; no form filling, redaction, or OCR integration in the annotation tool.

### Account security
- Resend email verification, one-time email verification, password reset, and TOTP MFA.
- MFA secret encrypted with AES-256-GCM derived from `AUTH_SECRET`; token consumption is atomic.

### Automated tests
- Vitest TOTP test vector and basic invariants.
- Playwright E2E smoke tests for dashboard, health route, design canvas, rich editor, EPUB and PDF workspaces.

## Configuration required
- PostgreSQL: `DATABASE_URL`; run `npm run db:migrate` and `npm run db:generate`.
- Auth: `AUTH_SECRET` (32+ random characters), `AUTH_URL`, `ADMIN_EMAIL`.
- Email: `RESEND_API_KEY`, `EMAIL_FROM` (verified sending domain).
- Payment: `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_LIVE=false` for sandbox, `PRO_MONTHLY_PRICE_BDT`.
- Cron: `CRON_SECRET`.
- AI (optional): `GEMINI_API_KEY`.

## Verification status
- ZIP archive integrity can be checked with `unzip -t`.
- Dependency installation timed out in this environment. Therefore TypeScript, ESLint, Vitest, Playwright, Prisma migration validation, provider callbacks and production build have not been executed here. Do not deploy to paying users until these checks pass in CI and SSLCommerz sandbox/live merchant tests are completed.


## Vercel build-log fixes (2026-12-04)

- Replaced explicit `any` refs in `EpubReader.tsx` with local structural TypeScript interfaces.
- Added stable React keys to all icon elements stored in the `RichTextStudio.tsx` toolbar array.
- Changed the Base32 decode output array in `lib/totp.ts` from `let` to `const`.
- Replaced the canvas preview's raw `<img>` with `next/image` (`unoptimized`) to remove the Next.js lint warning.
- ZIP archive integrity checked after patching. A fresh dependency install/build could not be rerun in this environment because `npm install` timed out; rerun `npm run build` on Vercel to confirm the result and surface any subsequent issues.
