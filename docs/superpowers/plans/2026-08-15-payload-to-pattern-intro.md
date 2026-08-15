# Payload to Pattern Intro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a premium 2.5-second “Payload → Pattern” opening to the homepage that plays once per browser session and hands off directly to the QR generator.

**Architecture:** A root-layout inline preflight script decides `play`, `reduce`, or `skip` before first paint using pathname, navigation type, reduced-motion preference, and `sessionStorage`. A homepage Client Component owns animation phase, keyboard/skip controls, scroll and inert locks, cleanup, and the split-panel handoff. CSS Modules provide the product-specific data-to-QR choreography without new dependencies.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, CSS Modules, existing Be Vietnam Pro font.

## Global Constraints

- Full intro timeline is exactly `2500ms`; exit begins before the final split-panel removal.
- Full intro plays once per `sessionStorage` session and never replays on browser back-forward restoration or internal navigation.
- Reduced-motion path resolves in less than `200ms`.
- Homepage QR generator remains rendered beneath the overlay.
- Decorative visuals use `aria-hidden`; Skip remains keyboard accessible and `Escape` exits.
- No logo orbit, particles, fake progress, video, Canvas, WebGL, or new package.
- Every exit path restores body overflow, inert state, `aria-busy`, pointer access, listeners, and timers.
- No Git commit or release is part of this task.

---

### Task 1: Preflight Session Policy

**Files:**
- Modify: `frontend/src/app/layout.tsx`

**Interfaces:**
- Produces: `<html data-qr-intro="play|reduce|skip">` before first paint.
- Produces: `[data-intro-shell]` landmarks for lifecycle locking without making the intro itself inert.

- [x] **Step 1: Run the external structural check and confirm it fails**

Run a temporary HTTP check against the current homepage that requires `data-qr-intro` and `data-intro-shell` markers.

- [x] **Step 2: Add synchronous inline preflight script**

Use `sessionStorage` key `qr-drninhmai:intro:payload-pattern:v1`, skip non-home routes and back-forward loads, and select reduced motion through `matchMedia('(prefers-reduced-motion: reduce)')`.

- [x] **Step 3: Mark shell landmarks**

Add `data-intro-shell` to navbar, homepage content, install prompt wrapper, and footer without changing their layout. Do not lock root `<main>` because it also contains the intro.

- [x] **Step 4: Run TypeScript/lint validation**

Run: `npm run lint -- src/app/layout.tsx`

Expected: exit `0`.

### Task 2: Intro Experience Component

**Files:**
- Create: `frontend/src/components/IntroExperience.tsx`
- Create: `frontend/src/components/IntroExperience.module.css`

**Interfaces:**
- Consumes: `document.documentElement.dataset.qrIntro`.
- Consumes: `[data-intro-shell]` landmarks.
- Produces: `data-testid="payload-pattern-intro"` while mounted.
- Produces: `data-intro-phase="holding|leaving"` for browser verification.

- [x] **Step 1: Confirm browser selector is absent before implementation**

Run the external browser check for `[data-testid="payload-pattern-intro"]` and confirm expected failure.

- [x] **Step 2: Implement lifecycle controller**

Use deterministic phases, normal exit at `2020ms`, panel removal at `2500ms`, reduced-motion exit below `200ms`, Skip, `Escape`, and shared cleanup.

- [x] **Step 3: Implement Payload → Pattern visual**

Render semantic data lanes, a deterministic SVG QR matrix, one scan pass, verification state, and split panels. Keep visual subtree `aria-hidden`.

- [x] **Step 4: Implement responsive CSS**

Use off-center desktop composition, stacked mobile composition at `390px`, `100svh`, safe-area padding, transform/opacity animation only, and reduced-motion overrides.

### Task 3: Homepage Integration

**Files:**
- Modify: `frontend/src/app/page.tsx`

**Interfaces:**
- Consumes: `IntroExperience`.
- Produces: `#qr-home-content` containing the existing generator and all existing homepage content.

- [x] **Step 1: Render intro before homepage content**

Wrap existing root content in a fragment, render `<IntroExperience />` first, and add `id="qr-home-content"` to the existing root container.

- [x] **Step 2: Run focused lint**

Run: `npm run lint -- src/app/layout.tsx src/app/page.tsx src/components/IntroExperience.tsx`

Expected: exit `0`.

### Task 4: Production and Browser Verification

**Files:**
- Verify only; no production file changes unless a failure exposes a defect.

**Interfaces:**
- Verifies: timing, replay policy, cleanup, accessibility, responsive layout, hydration, and console state.

- [x] **Step 1: Build production bundle**

Run: `npm run build`

Expected: exit `0` with homepage prerendered and no TypeScript error.

- [x] **Step 2: Test first and repeat visits**

Verify first homepage load shows the overlay, removal occurs at `2500ms`, refresh in the same tab skips it, and a fresh browser context plays it again.

- [x] **Step 3: Test alternate exit paths**

Verify Skip and `Escape` exit, back-forward restoration does not replay, and reduced motion resolves below `200ms`.

- [x] **Step 4: Test cleanup and responsive rendering**

Verify `body` overflow, inert, `aria-busy`, and pointer locks clear after every path. Capture desktop `1440px`, tablet, and mobile `390px` screenshots. Confirm no horizontal overflow, console error, hydration mismatch, or clipped Skip control.
