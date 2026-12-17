# Wide Desktop All Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every application route use a consistent `2080px` desktop page shell and prove route coverage with an automated browser audit.

**Architecture:** Add one shared shell system in `globals.css`, then migrate every route’s outer page container without globally redefining Tailwind max-width utilities. Preserve bounded inner artifacts such as forms, tickets, QR cards, and prose while making each desktop page composition occupy at least 75% of a `2560px` viewport.

**Tech Stack:** Next.js 16.3 App Router, React 19, Tailwind CSS 4, TypeScript, Playwright Core with system Chrome.

## Global Constraints

- Follow `frontend/AGENTS.md`; read relevant Next.js 16.3 documentation before changing application code.
- Work on `main` is explicitly approved by the user for this implementation.
- Every rendered route must expose exactly one outer `data-page-shell` element.
- Desktop shell maximum width is `2080px`.
- Desktop shell width ratio must be at least `0.75` at `1440px`, `1920px`, and `2560px`.
- Horizontal overflow must be at most `1px`.
- Preserve layouts from `320px` through `1024px`.
- Do not change APIs, database schema, authentication behavior, or route semantics.
- Do not restart backend, PostgreSQL, Redis, or tunnel services during deployment.

---

### Task 1: Add Wide-Layout Regression Audit

**Files:**
- Create: `frontend/scripts/wide-layout-regression.cjs`
- Modify: `frontend/package.json`
- Modify: `frontend/package-lock.json`

**Interfaces:**
- Consumes: `BASE_URL`, optional `CHROME_PATH`, and the rendered `data-page-shell` contract.
- Produces: `npm run test:wide-layout`, JSON metrics, and screenshots in `/tmp/qr-wide-layout-audit`.

- [ ] **Step 1: Install browser driver without bundled browser binaries**

Run:

```bash
cd frontend
npm install --save-dev playwright-core --ignore-scripts
```

- [ ] **Step 2: Write the route-manifest regression audit**

Create a script with this manifest and contract:

```js
const routes = [
  '/', '/articles', '/articles/chuyen-doi-so-y-ba-nhi-khoa', '/cases',
  '/contact', '/faq', '/instructions', '/privacy', '/terms', '/gioi-thieu',
  '/ung-ho', '/login', '/register', '/forgot-password', '/reset-password',
  '/verify-email', '/dashboard', '/events', '/events/create', '/events/wide-layout',
  '/q/wide-layout', '/vcard/wide-layout', '/ticket/wide-layout',
  '/register/wide-layout', '/scan/wide-layout', '/checkin/wide-layout',
];

const viewports = [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
];
```

For each route, seed `qr_user` before page code, fulfill `/api/**` with deterministic complete fixtures, dismiss the intro when present, wait for `data-page-shell`, and assert:

```js
assert.ok(shellRatio >= 0.75, `${route} shell ratio ${shellRatio}`);
assert.ok(horizontalOverflow <= 1, `${route} overflow ${horizontalOverflow}px`);
assert.equal(consoleErrors.length, 0, `${route} console errors`);
```

- [ ] **Step 3: Add the npm script**

```json
"test:wide-layout": "node scripts/wide-layout-regression.cjs"
```

- [ ] **Step 4: Run RED verification**

Run against current production container:

```bash
cd frontend
BASE_URL=http://127.0.0.1:3000 npm run test:wide-layout
```

Expected: FAIL because routes other than `/` have no `data-page-shell` or use less than 75% of the desktop viewport.

---

### Task 2: Add Shared Shell System

**Files:**
- Modify: `frontend/src/app/globals.css`
- Modify: `frontend/src/app/layout.tsx`
- Modify: `frontend/src/app/page.tsx`

**Interfaces:**
- Consumes: existing `--content-width`, navbar, footer, and home layout.
- Produces: `.app-page-shell`, `.app-page-shell-content`, `.app-page-shell-auth`, and `.app-page-shell-utility`.

- [ ] **Step 1: Read Next.js styling guidance**

Run:

```bash
cd frontend
rg --files node_modules/next/dist/docs | rg 'css|tailwind|styling' | head -20
```

Read the matching App Router styling guide before editing CSS or JSX.

- [ ] **Step 2: Add exact shell tokens and utilities**

Add to `globals.css`:

```css
:root {
  --content-width: 2080px;
  --page-shell-padding: clamp(1rem, 2.5vw, 4rem);
}

.app-page-shell {
  width: 100%;
  max-width: var(--content-width);
  margin-inline: auto;
  padding-inline: var(--page-shell-padding);
}

.app-page-shell-content,
.app-page-shell-auth,
.app-page-shell-utility {
  width: 100%;
  min-width: 0;
}

@media (min-width: 1280px) {
  .app-page-shell-auth,
  .app-page-shell-utility {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(420px, 0.72fr);
    align-items: center;
    gap: clamp(3rem, 6vw, 8rem);
  }
}
```

- [ ] **Step 3: Mark shared navigation, footer, and home page**

Use `app-page-shell` for navbar/footer containers and add `data-page-shell` only to the home page’s primary page shell. Expand the lower home section currently limited to `1020px`.

- [ ] **Step 4: Run home regression subset**

```bash
cd frontend
BASE_URL=http://127.0.0.1:3000 ROUTE_FILTER='^/$' npm run test:wide-layout
```

Expected: PASS for `/` at all desktop viewports and `390px` mobile.

---

### Task 3: Migrate Content and Information Routes

**Files:**
- Modify: `frontend/src/app/(content)/articles/page.tsx`
- Modify: `frontend/src/app/(content)/articles/[slug]/page.tsx`
- Modify: `frontend/src/app/(content)/cases/page.tsx`
- Modify: `frontend/src/app/(content)/contact/page.tsx`
- Modify: `frontend/src/app/(content)/faq/page.tsx`
- Modify: `frontend/src/app/(content)/instructions/page.tsx`
- Modify: `frontend/src/app/(content)/privacy/page.tsx`
- Modify: `frontend/src/app/(content)/terms/page.tsx`
- Modify: `frontend/src/app/gioi-thieu/page.tsx`
- Modify: `frontend/src/app/ung-ho/DonateClient.tsx`

**Interfaces:**
- Consumes: `.app-page-shell` and `.app-page-shell-content`.
- Produces: wide content compositions with readable bounded inner prose and `data-page-shell` coverage.

- [ ] **Step 1: Replace page-level `max-w-*` wrappers**

Each route outer wrapper uses:

```tsx
<div data-page-shell className="app-page-shell py-10 md:py-16">
  <div className="app-page-shell-content">...</div>
</div>
```

Keep `max-w-2xl` or `max-w-3xl` only on individual paragraphs, callouts, or form fields, never on the page shell.

- [ ] **Step 2: Expand desktop grids**

Use four-column card grids at `2xl` where current pages stop at two or three columns. For article/legal/instruction pages, use `xl:grid-cols-[minmax(0,1fr)_320px]` and place existing metadata, navigation, or actions in the supporting column without changing copy.

- [ ] **Step 3: Run content regression subset**

```bash
cd frontend
BASE_URL=http://127.0.0.1:3000 ROUTE_FILTER='articles|cases|contact|faq|instructions|privacy|terms|gioi-thieu|ung-ho' npm run test:wide-layout
```

Expected: PASS for every content route.

---

### Task 4: Migrate Account Routes

**Files:**
- Modify: `frontend/src/app/login/page.tsx`
- Modify: `frontend/src/app/register/page.tsx`
- Modify: `frontend/src/app/forgot-password/page.tsx`
- Modify: `frontend/src/app/reset-password/page.tsx`
- Modify: `frontend/src/app/verify-email/page.tsx`

**Interfaces:**
- Consumes: `.app-page-shell` and `.app-page-shell-auth`.
- Produces: full-width desktop auth compositions and unchanged mobile single-card flows.

- [ ] **Step 1: Add the wide auth shell**

Use this outer structure in every state, including success/error states:

```tsx
<div data-page-shell className="app-page-shell min-h-[calc(100vh-64px)] py-10 md:py-16">
  <div className="app-page-shell-auth">
    <section className="hidden xl:block">...</section>
    <section className="w-full max-w-2xl justify-self-end">...</section>
  </div>
</div>
```

Reuse existing branding, heading, and explanatory copy in the desktop context panel. Do not change submit handlers or authentication calls.

- [ ] **Step 2: Run account regression subset**

```bash
cd frontend
BASE_URL=http://127.0.0.1:3000 ROUTE_FILTER='login|register$|forgot-password|reset-password|verify-email' npm run test:wide-layout
```

Expected: PASS with form controls inside viewport and no mobile overflow.

---

### Task 5: Migrate Dashboard and Event Routes

**Files:**
- Modify: `frontend/src/app/dashboard/page.tsx`
- Modify: `frontend/src/app/events/page.tsx`
- Modify: `frontend/src/app/events/create/page.tsx`
- Modify: `frontend/src/app/events/[eventCode]/page.tsx`

**Interfaces:**
- Consumes: `.app-page-shell` and seeded `qr_user` fixture.
- Produces: wide tables, forms, event grids, loading states, and error states.

- [ ] **Step 1: Wrap loading and error states**

Every early return renders the same outer shell:

```tsx
if (loading) return (
  <div data-page-shell className="app-page-shell py-16 text-center animate-pulse">
    Đang tải...
  </div>
);
```

- [ ] **Step 2: Replace page-level width limits**

Replace `max-w-7xl`, `max-w-6xl`, and `max-w-2xl` outer wrappers with `app-page-shell`. Keep field widths only where needed. Expand event lists to `2xl:grid-cols-4` and make dashboard tables horizontally scrollable inside the shell rather than overflowing the document.

- [ ] **Step 3: Run management regression subset**

```bash
cd frontend
BASE_URL=http://127.0.0.1:3000 ROUTE_FILTER='dashboard|events' npm run test:wide-layout
```

Expected: PASS with deterministic API fixtures and no redirects.

---

### Task 6: Migrate Public Utility Routes

**Files:**
- Modify: `frontend/src/app/q/[shortCode]/page.tsx`
- Modify: `frontend/src/app/vcard/[shortCode]/page.tsx`
- Modify: `frontend/src/app/ticket/[ticketCode]/page.tsx`
- Modify: `frontend/src/app/register/[eventCode]/page.tsx`
- Modify: `frontend/src/app/scan/[eventCode]/page.tsx`
- Modify: `frontend/src/app/checkin/[ticketCode]/page.tsx`

**Interfaces:**
- Consumes: `.app-page-shell` and `.app-page-shell-utility`.
- Produces: wide desktop utility layouts for success, loading, and error states.

- [ ] **Step 1: Add shell to every return branch**

Each route must expose `data-page-shell` before asynchronous data resolves and when lookup fails.

- [ ] **Step 2: Use artifact-plus-context desktop grids**

Keep QR, vCard, ticket, scanner, and registration artifacts bounded with their existing `max-w-sm` or `max-w-md`. Place them inside `app-page-shell-utility`; use the other column for existing event information, status, instructions, or actions.

- [ ] **Step 3: Run utility regression subset**

```bash
cd frontend
BASE_URL=http://127.0.0.1:3000 ROUTE_FILTER='/q/|/vcard/|/ticket/|/register/wide|/scan/|/checkin/' npm run test:wide-layout
```

Expected: PASS for fixture-backed success and lookup-error states.

---

### Task 7: Release and Production Verification

**Files:**
- Modify: `CHANGELOG.md`
- Modify: `frontend/package.json`
- Modify: `frontend/package-lock.json`

**Interfaces:**
- Consumes: completed route migrations and green audit.
- Produces: version `1.5.0`, GitHub release, and deployed frontend container.

- [ ] **Step 1: Bump release metadata**

Set package version to `1.5.0` and add a changelog entry dated `2026-08-15` describing full-route desktop widening and responsive verification.

- [ ] **Step 2: Run complete local verification**

```bash
cd frontend
npm run build
npx tsc --noEmit
npm run test:wide-layout
npm audit --omit=dev --audit-level=high
cd ..
git diff --check
```

Run ESLint for every changed TypeScript file and report existing unrelated lint debt separately.

- [ ] **Step 3: Commit, tag, and publish**

```bash
git add CHANGELOG.md docs/superpowers frontend/package.json frontend/package-lock.json frontend/scripts frontend/src
git commit -m "fix: expand all desktop page layouts"
git tag -a v1.5.0 -m "QR.DrNinhMai v1.5.0"
git push origin main
git push origin v1.5.0
gh release create v1.5.0 --title "QR.DrNinhMai v1.5.0" --target main --notes-file /tmp/qr-v1.5.0-release-notes.md
```

- [ ] **Step 4: Deploy frontend only**

```bash
docker compose build --no-cache frontend
docker compose up -d --no-deps frontend
```

- [ ] **Step 5: Verify production**

Run the full wide-layout audit and intro smoke against `https://qr.drninhmai.io.vn`. Confirm HTTP `200`, footer `v1.5.0`, all containers running, and frontend restart count `0`.
