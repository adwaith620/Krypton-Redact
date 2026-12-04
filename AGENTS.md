# AGENTS.md - Krypton-Redact Collaboration Spec

## 1. Repository, Hosting & Core Workflow
- **Repository:** https://github.com/adwaith620/Krypton-Redact
- **Hosting Target:** Locally hosted Node.js server (`npm run build && npm run start` on `http://localhost:3000`). Do NOT use Vercel-specific adapters, Edge runtime flags, Vercel Blob, or Vercel Analytics.
- **Core User Flow:**
  1. User uploads a `.pdf` document on the frontend.
  2. Server processes the PDF through a pluggable redaction engine (powered by `GEMINI_API_KEY` + PDF manipulation).
  3. Frontend renders the **Original PDF** and **Redacted PDF** side by side with synchronized page navigation and zoom for human review.
  4. Human reviewer inspects the changes, confirms approval, and downloads the sanitized `.pdf` file.
- **Tech Stack:** Next.js 15 (App Router), TypeScript (strict mode), Tailwind CSS, customized `shadcn/ui` primitives, `pdfjs-dist` (rendering), `pdf-lib` (PDF assembly), `@google/genai` (server-side Gemini SDK).
- **Skill Reference:** Both agents must read and follow `SKILLS.md` alongside this file before writing code.

## 2. Mandatory Verify-Then-Push GitHub Protocol
Every completed task or milestone by either Codex or Antigravity MUST be verified locally and pushed to `origin main` before finishing:
1. **Run Verification Suite (All must pass with zero errors):**
   - Type safety: `npx tsc --noEmit`
   - Automated tests (when backend/lib files change): `npm test`
   - Production build check: `npm run build`
   - Runtime check (for UI/API changes): Start local server (`npm run start`), verify `GET http://localhost:3000/api/health` returns `200 OK`, and inspect rendered UI in the browser.
2. **Secret & Hygiene Check:**
   - Run `git status` and `git diff --cached --name-only` to confirm `.env.local`, `.env*`, `node_modules/`, and `.next/` are never staged.
3. **Sync, Commit & Push:**
   - Pull latest peer changes first to avoid merge conflicts: `git pull --rebase origin main`
   - Stage only files within your ownership scope (`git add <paths>`)
   - Commit with a clear Conventional Commit message (e.g., `feat(api): add pluggable pdf redaction pipeline` or `feat(ui): build synchronized side-by-side pdf viewer`)
   - Push immediately to GitHub: `git push origin main`
   - If any verification step or rebase fails, resolve it completely before pushing.

## 3. Coworking File Ownership (Codex + Antigravity)
To prevent merge conflicts during parallel work:
- **OpenAI Codex owns:**
  - `lib/` (pluggable redaction engine interface, stub implementation, Gemini server client, validation, rate limiting)
  - `app/api/**` (`POST /api/redact`, `GET /api/health`, local telemetry/download handlers)
  - `scripts/` and `__tests__/` (unit tests and PDF pipeline checks)
- **Google Antigravity owns:**
  - `app/` pages and layouts (`/`, `/privacy`, `/terms`, `not-found.tsx`, `sitemap.ts`, `robots.ts`, `opengraph-image.tsx`)
  - `components/` (PDF dropzone, side-by-side synchronized PDF comparison viewer, human review sign-off controls, cookie banner, footer)
  - `styles/` and Tailwind theme tokens
- **Shared Immutable Contract (`types/redaction.ts`):** Neither agent may alter exported TypeScript interfaces without updating both backend and frontend consumers.

## 4. Pluggable Redaction Architecture (Removal Method Deferred)
The exact PII removal algorithm will be supplied in a later step. Codex must isolate the removal logic behind a clean strategy interface so the entire frontend and PDF pipeline work end-to-end immediately:
- Create `types/redaction.ts` defining:
  - `RedactionFinding`: `{ id: string; page: number; label: string; category: string; confidence: number; approved: boolean }`
  - `RedactionResult`: `{ originalFileName: string; redactedPdfBase64: string; pageCount: number; findings: RedactionFinding[]; processingMs: number }`
  - `RedactionStrategy`: `{ name: string; redactPdf(pdfBuffer: ArrayBuffer, options?: { approvedIds?: string[] }): Promise<RedactionResult> }`
- Create `lib/redaction/stubStrategy.ts` using `pdf-lib` to clone the uploaded PDF and return a valid `RedactionResult` so Antigravity can build and test the side-by-side PDF comparison viewer and download flow right away.
- Create `lib/gemini.ts` initializing `@google/genai` with `process.env.GEMINI_API_KEY` (defaulting to `gemini-4-hydrogen` for reasoning and `gemini-3.5-flash-lite` for structured extraction) ready to plug into the final removal strategy.

## 5. Security & Local Server Rules
- **Zero Secrets on Frontend:** `GEMINI_API_KEY` must ONLY be read inside `lib/` or `app/api/**`. Never expose `NEXT_PUBLIC_GEMINI_API_KEY` or import `@google/genai` in client components.
- **Localhost URL Resolution:** Set `metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000')` in `app/layout.tsx` so local OpenGraph images, sitemaps, and canonical links build cleanly without warnings.
- **File Upload Hardening:** Enforce `.pdf` MIME type (`application/pdf`), magic-byte `%PDF-` header verification, and a strict file size limit (15 MB) on both client and server.
- **Human-in-the-Loop Gate:** The **Download Redacted PDF** button must remain disabled until the reviewer explicitly checks/clicks the human review confirmation control.

## 6. Mandatory 20-Point Pre-Launch Checklist (Local Production Ready)
Before marking the application complete and pushing the final build, verify every item below:
1. **Privacy Policy Page:** `/privacy` route exists and is linked in the global footer.
2. **Terms & Conditions Page:** `/terms` route exists and is linked in the global footer.
3. **Secrets Off Frontend:** `GEMINI_API_KEY` exists only in `.env.local` (gitignored) and server code.
4. **Transport & Security Headers:** Configure `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and `Referrer-Policy` in `next.config.ts` so `http://localhost:3000` works without SSL errors; gate `Strict-Transport-Security` and HTTPS redirect behind `process.env.ENABLE_HTTPS === 'true'`.
5. **Cookie Consent Banner:** Accessible, dismissible consent banner persisted in `localStorage`.
6. **Meta Titles & Descriptions:** Unique `metadata` exports on all routes.
7. **Social Preview Image:** `app/opengraph-image.tsx` or `public/og.png` wired into OpenGraph/Twitter metadata with `metadataBase` set to `http://localhost:3000`.
8. **Favicon:** `app/icon.svg` and `app/favicon.ico` configured.
9. **Sitemap & Robots:** `app/sitemap.ts` and `app/robots.ts` implemented and returning valid output.
10. **Image Alt Text:** Descriptive `alt` text on every image and SVG graphic.
11. **Image Compression:** All raster images optimized via `next/image` (WebP/AVIF).
12. **Page Load Speed:** Lazy-load `pdfjs-dist` worker and heavy viewer panes so initial bundle stays lean.
13. **Color Contrast:** All text, badges, and buttons meet WCAG AA (`4.5:1` normal text, `3:1` large text/UI borders).
14. **Mobile Friendly:** Tested at `375px` mobile (stacked/tabbed PDF comparison) and `1440px` desktop (side-by-side split view) with zero horizontal scroll.
15. **Custom 404 Page:** `app/not-found.tsx` styled in the site's design system with a link back to `/`.
16. **Zero Broken Links:** All header, footer, legal, and action links verified.
17. **Form Validation:** Client and server validation for PDF file type, size, and corrupt files with clear inline alerts.
18. **Spam/Bot Protection:** Honeypot field and in-memory IP rate limiting on `POST /api/redact` (zero external Redis/cloud dependency).
19. **Local Analytics:** Self-contained privacy-respecting local analytics hook (storing anonymous session counters locally without external network calls).
20. **One Clear Call to Action:** Above the fold, present a single unmistakable primary CTA (`Upload PDF to Redact`).