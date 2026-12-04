# REZA WRITTING STUDIO

A single-project Next.js application for local-first HTML authoring, live preview, visual text/style editing, book/document drafting, and export utilities.

## Important implementation scope
This repository provides a deployable foundation with working local project storage, HTML/CSS/JS editing, sandboxed preview, bidirectional visual text/style updates for supported DOM elements, book/document editing, HTML/ZIP/TXT export, optional Gemini API route, and an optional Prisma cloud data model. It does **not** claim that every advanced feature in the original specification (full-fidelity PDF/DOCX round-tripping, OCR, production authentication UX, full drag-and-drop page builder, EPUB conformance certification, admin console, billing) is complete. Those require additional engines, provider credentials, and extensive QA. Unsupported imports/exports are reported rather than presented as successful.

## Local setup
1. Install Node.js 20.9+.
2. Extract this ZIP and run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Run `npm run dev` and open http://localhost:3000.
5. Local projects are stored in the browser's IndexedDB and work without a database.

## Cloud setup
1. Create a Vercel project by importing this repository.
2. Provision PostgreSQL (e.g. Neon) and set `DATABASE_URL`.
3. Set a strong `AUTH_SECRET`.
4. Optionally provision Vercel Blob and set `BLOB_READ_WRITE_TOKEN`.
5. Optionally set `GEMINI_API_KEY` and `GEMINI_MODEL`.
6. Run `npx prisma migrate deploy` (after creating/applying a migration) or `npx prisma db push` for initial schema provisioning.
7. Deploy. The browser-local mode remains available if cloud services are not configured.

## Environment variables
See `.env.example`. Secrets are read only by server routes. Never put provider keys in `NEXT_PUBLIC_*` variables.

## Current modules
- Dashboard and module navigation
- HTML/CSS/JS workspace with file tabs, auto-save, format, import/export
- sandboxed live preview with mobile/tablet/desktop sizing
- Visual Edit Mode: editable text and supported inline style updates are synchronized back into source
- Book/Document editor with Bengali, Arabic, Urdu and English input, RTL toggle, basic formatting
- Local project manager, IndexedDB persistence, duplicate/delete/favorite
- HTML, TXT, JSON project bundle and ZIP export
- Secure server-side Gemini proxy with Zod validation and explicit user-triggered generation
- PWA manifest and service worker shell

## Security notes
Preview is isolated in a sandboxed iframe with scripts enabled but without same-origin privileges. Do not add `allow-same-origin` casually. Visual mode uses a `postMessage` bridge with a per-preview channel token. The preview should be treated as untrusted content. The AI route validates input and keeps the API key server-side. Add an auth provider and per-user authorization before enabling shared cloud records in a public multi-user deployment.

## QA
Run:
- `npm run typecheck`
- `npm run lint`
- `npm test`
- `npm run build`

Build success and third-party integrations cannot be guaranteed until dependencies are installed and real environment credentials are supplied.

## Expanded source package
- Browser-side ZIP import/export for HTML, CSS, JavaScript and TXT files.
- 20 MB import validation and extension checks.
- Browser print dialog entry point for PDF output; pagination/font fidelity depends on browser and installed fonts.
- Health/configuration endpoint at `/api/health`.
- Prisma project-version, app-setting and audit-log models.

## Not yet complete
This delivery is not yet the fully specified production platform. Production authentication and tenant authorization, PostgreSQL-backed project synchronization, full arbitrary DOM-to-source synchronization, OCR, faithful PDF layout editing, DOCX round-trip, validated EPUB 3, advanced drag/drop design canvas, payment/entitlements, admin UI, and end-to-end/device QA remain to be implemented. Unsupported functionality is not claimed as finished. Do not enable public multi-user cloud APIs until authentication and owner-scoped authorization are implemented.

Dependency installation timed out in the generation environment; TypeScript, lint, tests and production build have not been run here. Run `npm install`, `npm run check`, and `npm run build` locally or in CI.

## Document and ebook tools added
- DOCX export generated in-browser with the `docx` package.
- DOCX text import using Mammoth (text extraction; complex layouts, images, headers and footers are not preserved).
- EPUB 3 export with package metadata, navigation document, XHTML content and stylesheet.
- EPUB import extracts reading-order text from EPUB package/spine; it is a text extraction workflow, not a full visual EPUB reader.
- Image OCR using Tesseract.js (`ben+eng+ara` default). The OCR language data may need to download on first use and accuracy depends on image quality and language support.
- Print / Save as PDF through the browser print dialog; this is not a server-side, pixel-perfect PDF renderer.

## Remaining production work (not represented as complete)
- Production authentication, password reset, verified email, role/tenant authorization and owner-scoped cloud sync.
- PostgreSQL CRUD APIs and conflict-safe sync; the Prisma schema alone does not activate cloud storage.
- Full Tiptap rich-text editing, page layout, headers/footers, footnotes, tables and reliable print pagination.
- Advanced visual design canvas, drag/drop layers and full bidirectional DOM-to-source editing.
- EPUB visual reader, EPUB accessibility validation, and fidelity testing across reading apps.
- PDF import/editing and OCR for PDF documents (current OCR accepts images only).
- Payment provider, subscriptions, quotas, admin dashboard and audit workflows.
- Automated browser, security, accessibility, mobile and production deployment tests.

Do not deploy as a public multi-user SaaS or accept sensitive documents until authentication, authorization, storage isolation and security testing have been independently reviewed.


## Authentication, cloud sync and admin
- Registration/login endpoints: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/session`.
- Passwords are hashed with bcrypt; sessions use signed HttpOnly cookies. `AUTH_SECRET` must be at least 32 characters.
- Set `ADMIN_EMAIL` to your own private administrator email before registering. The example file leaves it blank deliberately. Only a matching email is assigned the `ADMIN` role; do not use a public, guessable admin address.
- Authenticated project sync: `GET/PUT /api/projects/sync`. Records are scoped to the current user. Sync uses a simple timestamp rule and is not a full conflict-resolution engine.
- Admin user management: `GET/PATCH /api/admin/users`. Admin can assign FREE/PRO manually. This is not connected to a payment provider.
- Gemini API is login-protected. Daily request limits: FREE 10, PRO 100, ADMIN 1000 AI requests (a provider failure may still consume a request). Configure `GEMINI_API_KEY`.
- PDF text extraction and scanned-PDF OCR are available in the writing workspace. OCR is limited to 80 pages; selectable text extraction to 500 pages; PDF file size limit 60 MB.

## Database migration
`prisma/migrations/20261204000000_init/migration.sql` is included. Configure `DATABASE_URL`, then run `npm run db:migrate` and `npm run db:generate`.

## Remaining limitations
There is no payment checkout/webhook, password reset or email verification, MFA, OAuth, complete rich-text page-layout engine, full drag/drop design canvas, EPUB visual reader, PDF annotation/editor, or full end-to-end test suite. PRO entitlements are currently admin-assigned. The project sync is a basic authenticated push/pull implementation and should be load-tested and upgraded with conflict resolution before production use.

## New feature modules (Dec 2026)

### Payments and PRO subscription
- SSLCommerz hosted checkout adapter is included for BDT. Set `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_LIVE`, and `PRO_MONTHLY_PRICE_BDT`.
- Success/IPN callbacks validate the transaction server-to-server before setting the user plan to PRO. The subscription expires after 30 days; Vercel Cron runs `/api/cron/subscriptions` daily, downgrades expired plans and sends a renewal reminder. Protect cron with `CRON_SECRET`.
- **Important billing distinction:** this implementation is auto-activation + expiry + reminder. It does not silently charge a saved card/wallet for automatic recurring renewal. True auto-debit requires an approved SSLCommerz tokenized recurring mandate and provider-side recurring credentials; do not advertise auto-renewal until that merchant capability is approved and integrated. Users renew through hosted checkout.

### Rich text, design, EPUB, PDF
- Tiptap rich-text editor with formatting, alignment, undo/redo, A4/Letter multi-column page-flow preview, local browser autosave, HTML/DOCX/EPUB export and print-to-PDF. Page count is an estimate; browser print remains the final pagination authority.
- Design canvas supports draggable text/shape/image-URL elements, layer ordering, numeric position/size controls, colors and HTML export. It is a functional lightweight canvas, not a full professional vector editor (no bezier paths, group transforms, or asset library).
- EPUB.js reader renders EPUB chapters with previous/next and keyboard navigation.
- PDF annotation workspace renders pages and overlays text, highlight and rectangle annotations, then embeds them into an exported PDF. It does not rewrite/remove existing PDF text or perform OCR redaction; use a dedicated PDF editor for those tasks.

### Account security
- Email verification and password reset use one-time hashed tokens delivered by Resend. Configure `RESEND_API_KEY`, `EMAIL_FROM`, and `AUTH_URL`.
- TOTP authenticator MFA uses a 30-second code, one-step clock tolerance and AES-GCM encrypted secret storage using `AUTH_SECRET`. Configure MFA from Settings after signing in.

### Tests
- `npm test` runs Vitest unit tests.
- `npm run test:e2e` runs Playwright browser tests. Install browser binaries with `npx playwright install chromium` before running locally/CI.
- Run `npm run check`, `npm run test:e2e`, and `npm run build` in CI after installing dependencies and applying database migrations.


### Latest Vercel lint patch
The reported lint blockers in `EpubReader.tsx`, `RichTextStudio.tsx`, and `lib/totp.ts` have been corrected. The canvas image preview now uses `next/image` with optimization disabled for user-provided URLs. The patch archive passed `unzip -t`; dependency installation timed out in the patching environment, so run a fresh Vercel deployment to verify the full build.
