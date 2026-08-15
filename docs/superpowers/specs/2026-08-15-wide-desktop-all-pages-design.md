# Wide Desktop All Pages Design

**Status:** Approved on August 15, 2026

## Goal

Make every application page use nearly the full desktop viewport, matching the home page wide-desktop treatment, while preserving mobile and tablet behavior.

## Problem

The application has inconsistent page-level width limits. The home generator now uses a `2080px` shell, but many other routes still use `max-w-2xl`, `max-w-4xl`, `max-w-6xl`, or `max-w-7xl`. On a `2560px` display these shells can use only 26–50% of the viewport, creating large empty margins and making pages look compressed.

Small semantic components such as dialogs, QR cards, ticket cards, form controls, and readable prose blocks are not page shells. They may retain bounded widths when placed inside a wide page composition.

## Success Criteria

- Every rendered route has one identifiable page shell using `data-page-shell`.
- At viewport widths of `1440px`, `1920px`, and `2560px`, each page shell uses at least 75% of the viewport width.
- Page shells share the same maximum width as the home page, navbar, and footer: `2080px`.
- Desktop horizontal padding is responsive: `40px` at large widths and `64px` at `2xl` widths.
- No tested route has horizontal overflow greater than `1px`.
- Mobile and tablet layouts from `320px` through `1024px` remain functionally unchanged.
- Text, controls, tables, charts, images, QR codes, and ticket cards remain visible and usable.
- Existing API behavior, authentication behavior, routing, and business logic remain unchanged.

## Architecture

### Shared Shell

Add shared page-shell utilities in `frontend/src/app/globals.css`:

- `.app-page-shell`: page-level width, centering, and responsive padding.
- `.app-page-shell-content`: wide content composition for list, dashboard, and information pages.
- `.app-page-shell-auth`: wide two-column desktop composition for account flows.
- `.app-page-shell-utility`: wide desktop composition for QR redirect, vCard, ticket, registration, scanner, and check-in flows.

All utilities use `width: 100%`, `max-width: 2080px`, and the same responsive side padding as the home page. Route components use `data-page-shell` on the outer shell so automated coverage can detect omissions.

Do not redefine Tailwind `maxWidth` values and do not globally override every `max-w-*` class. Those approaches would unintentionally resize dialogs, modal panels, QR artifacts, and form controls.

### Route Migration

#### Home

- `/`
- Keep the generator shell as baseline.
- Expand lower home sections still limited to `1020px` so the complete page follows one desktop width system.

#### Content and Information

- `/articles`
- `/articles/[slug]`
- `/cases`
- `/contact`
- `/faq`
- `/instructions`
- `/privacy`
- `/terms`
- `/gioi-thieu`
- `/ung-ho`

Use the shared wide shell for hero and page composition. Preserve readable prose lengths by using wide desktop grids with a main content region and a supporting navigation, metadata, actions, or summary rail. Existing content remains unchanged.

#### Account Flows

- `/login`
- `/register`
- `/forgot-password`
- `/reset-password`
- `/verify-email`

Replace the isolated narrow card composition on desktop with a wide two-column shell: branded context panel plus bounded form/status panel. Keep the existing single-card mobile layout.

#### Management and Events

- `/dashboard`
- `/events`
- `/events/create`
- `/events/[eventCode]`

Use the full wide shell. Expand tables and card grids at `xl` and `2xl`, while retaining current single-column and stacked behavior below desktop breakpoints.

#### Public Utility Flows

- `/q/[shortCode]`
- `/vcard/[shortCode]`
- `/ticket/[ticketCode]`
- `/register/[eventCode]`
- `/scan/[eventCode]`
- `/checkin/[ticketCode]`

Use a wide utility shell on desktop. Keep the primary QR, vCard, ticket, registration, scanner, or check-in artifact at an appropriate bounded size and use remaining space for existing status, instructions, event information, or actions. Keep mobile artifact-first layouts unchanged.

## Responsive Rules

- `320px–1024px`: preserve existing mobile/tablet stacking and spacing.
- `1025px–1279px`: allow existing desktop transitions without forcing the wide grid.
- `1280px–1439px`: page shell fills available width with standard large padding.
- `1440px–2079px`: page content uses expanded grids and typography where appropriate.
- `2080px+`: page shell stops at `2080px` and remains centered with intentional margins.

## Testing Strategy

Create a Playwright regression audit that owns an explicit route manifest. Tests run against a production build and cover `1440×900`, `1920×1080`, and `2560×1440` desktop viewports plus `390×844` mobile.

For every route pattern, assert:

- HTTP page load completes.
- `data-page-shell` exists.
- Desktop shell width ratio is at least `0.75`.
- Document horizontal overflow is at most `1px`.
- Primary heading and primary action remain inside the viewport.
- Browser console and page errors are empty.

Protected and dynamic routes use deterministic browser fixtures: seeded `localStorage`, API interception, and representative route parameters. Public article slugs use generated paths from the production build.

Capture one desktop screenshot per route pattern at `1920×1080` and one mobile screenshot per route group at `390×844` for visual review.

Run final verification with:

- Wide-layout regression audit.
- Intro timing and once-per-session smoke test.
- `npm run build`.
- `npx tsc --noEmit`.
- ESLint for every changed TypeScript file, with existing unrelated lint debt reported separately.
- `npm audit --omit=dev --audit-level=high`.
- `git diff --check`.

## Release

- Release version: `1.5.0`.
- Update `CHANGELOG.md`, `frontend/package.json`, and `frontend/package-lock.json`.
- Rebuild and restart only the `frontend` Docker service with `--no-deps`.
- Verify the public site at desktop and mobile widths after deployment.
- Do not restart PostgreSQL, Redis, backend, or tunnel services.

## Non-Goals

- No API or database schema changes.
- No authentication-flow changes.
- No copywriting rewrite.
- No new charting library or component framework.
- No global Tailwind max-width redefinition.
