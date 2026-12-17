import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:3001';
const chromePath = process.env.CHROME_PATH || '/usr/bin/google-chrome';
const routeFilter = process.env.ROUTE_FILTER ? new RegExp(process.env.ROUTE_FILTER) : null;
const screenshotDirectory = process.env.SCREENSHOT_DIR || '/tmp/qr-wide-layout-audit';
const animatedFormRoutes = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]);

const routes = [
  '/',
  '/articles',
  '/articles/chuyen-doi-so-y-ba-nhi-khoa',
  '/cases',
  '/contact',
  '/faq',
  '/instructions',
  '/privacy',
  '/terms',
  '/gioi-thieu',
  '/ung-ho',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/dashboard',
  '/events',
  '/events/create',
  '/events/wide-layout',
  '/q/wide-layout',
  '/vcard/wide-layout',
  '/ticket/wide-layout',
  '/register/wide-layout',
  '/scan/wide-layout',
  '/checkin/wide-layout',
].filter((route) => !routeFilter || routeFilter.test(route));

const desktopViewports = [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1440 },
];
const mobileViewport = { width: 390, height: 844 };

const eventFixture = {
  id: 1,
  eventCode: 'wide-layout',
  title: 'Sự kiện kiểm thử bố cục desktop',
  description: 'Dữ liệu ổn định phục vụ kiểm thử responsive.',
  location: 'Hà Nội',
  startDate: '2026-08-15T08:00:00.000Z',
  endDate: '2026-08-15T10:00:00.000Z',
  status: 'Published',
  maxCapacity: 200,
  totalTickets: 24,
  checkedIn: 8,
  checkedInCount: 8,
  checkInSecret: '246810',
  sessions: [],
};

const ticketFixture = {
  id: 1,
  ticketCode: 'wide-layout',
  attendeeName: 'Nguyễn Văn Kiểm Thử',
  attendeeEmail: 'test@example.com',
  attendeePhone: '0900000000',
  organization: 'QR.DrNinhMai',
  ticketType: 'VIP',
  status: 'Active',
  checkedInAt: null,
  event: eventFixture,
};

const vcardFixture = {
  firstName: 'Ninh',
  lastName: 'Mai',
  title: 'Bác sĩ',
  company: 'QR.DrNinhMai',
  mobile: '0900000000',
  workPhone: '0240000000',
  email: 'contact@example.com',
  website: 'https://qr.drninhmai.io.vn',
  address: 'Hà Nội, Việt Nam',
  notes: 'Danh thiếp kiểm thử bố cục.',
  avatarUrl: '',
};

function jsonResponse(route, body, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json; charset=utf-8',
    body: JSON.stringify(body),
  });
}

async function fulfillApi(route) {
  const request = route.request();
  const requestURL = new URL(request.url());
  const pathname = requestURL.pathname;

  if (pathname === '/api/qrcodes/1') return jsonResponse(route, []);
  if (pathname === '/api/events/user/1') return jsonResponse(route, [eventFixture]);
  if (pathname === '/api/events/1/tickets') return jsonResponse(route, []);
  if (pathname === '/api/events/1/stats') {
    return jsonResponse(route, {
      totalTickets: 24,
      checkedInCount: 8,
      pendingCount: 16,
      percentage: 33,
    });
  }
  if (pathname === '/api/events/wide-layout') return jsonResponse(route, eventFixture);
  if (pathname === '/api/q/data/wide-layout') return jsonResponse(route, vcardFixture);
  if (pathname === '/api/tickets/wide-layout') return jsonResponse(route, ticketFixture);

  return jsonResponse(route, {});
}

function safeRouteName(route) {
  if (route === '/') return 'home';
  return route.replace(/^\//, '').replace(/[^a-z0-9]+/gi, '-').replace(/-+$/, '');
}

async function inspectRoute(page, route, viewport) {
  const consoleErrors = [];
  const onConsole = (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  };
  const onPageError = (error) => consoleErrors.push(error.message);

  page.on('console', onConsole);
  page.on('pageerror', onPageError);

  try {
    const response = await page.goto(`${baseURL}${route}?wide_layout_audit=${viewport.width}`, {
      waitUntil: 'domcontentloaded',
      timeout: 15000,
    });
    assert.ok(response, `${route} returned no document response`);
    assert.ok(response.status() < 500, `${route} returned HTTP ${response.status()}`);

    const intro = page.locator('[data-testid="payload-pattern-intro"]');
    if (await intro.isVisible().catch(() => false)) {
      await page.locator('[data-qr-intro-skip]').click({ force: true });
      await intro.waitFor({ state: 'hidden', timeout: 3000 });
    }

    const shell = page.locator('[data-page-shell]').first();
    await shell.waitFor({ state: 'visible', timeout: 3000 });
    await page
      .locator('[data-page-shell].animate-pulse, [data-page-shell] .animate-pulse')
      .first()
      .waitFor({ state: 'hidden', timeout: 10000 });
    if (animatedFormRoutes.has(route)) {
      await page.waitForFunction(() => {
        const shellElement = document.querySelector('[data-page-shell]');
        const form = shellElement?.querySelector('form');
        if (!(shellElement instanceof HTMLElement) || !(form instanceof HTMLElement)) return true;

        let element = form;
        while (element && element !== shellElement) {
          if (Number.parseFloat(getComputedStyle(element).opacity) < 0.99) return false;
          element = element.parentElement;
        }
        return true;
      }, undefined, { timeout: 5000 });
    }

    const metrics = await page.evaluate(() => {
      const shellElement = document.querySelector('[data-page-shell]');
      if (!(shellElement instanceof HTMLElement)) throw new Error('data-page-shell unavailable');
      const shellRect = shellElement.getBoundingClientRect();
      const heading = shellElement.querySelector('h1, h2');
      const headingRect = heading instanceof HTMLElement ? heading.getBoundingClientRect() : null;

      return {
        shellCount: document.querySelectorAll('[data-page-shell]').length,
        shellRatio: shellRect.width / window.innerWidth,
        shellLeft: shellRect.left,
        shellRight: shellRect.right,
        horizontalOverflow: document.documentElement.scrollWidth - window.innerWidth,
        loadingIndicatorCount: Number(shellElement.matches('.animate-pulse'))
          + shellElement.querySelectorAll('.animate-pulse').length,
        headingWithinViewport: !headingRect || (
          headingRect.left >= -1 && headingRect.right <= window.innerWidth + 1
        ),
        finalPathname: window.location.pathname,
      };
    });

    assert.equal(metrics.shellCount, 1, `${route} has ${metrics.shellCount} page shells`);
    if (viewport.width >= 1280) {
      assert.ok(metrics.shellRatio >= 0.75, `${route} shell ratio ${metrics.shellRatio.toFixed(3)}`);
    }
    assert.ok(metrics.shellLeft >= -1, `${route} shell begins outside viewport`);
    assert.ok(metrics.shellRight <= viewport.width + 1, `${route} shell ends outside viewport`);
    assert.ok(metrics.horizontalOverflow <= 1, `${route} overflow ${metrics.horizontalOverflow}px`);
    assert.equal(metrics.loadingIndicatorCount, 0, `${route} still shows loading state`);
    assert.equal(metrics.headingWithinViewport, true, `${route} heading outside viewport`);

    if (viewport.width === 1920 || viewport.width === 390) {
      await page.screenshot({
        path: path.join(screenshotDirectory, `${safeRouteName(route)}-${viewport.width}.png`),
        fullPage: false,
        caret: 'initial',
      });
    }
    assert.deepEqual(consoleErrors, [], `${route} console errors: ${consoleErrors.join(' | ')}`);

    return { route, viewport: viewport.width, ...metrics };
  } finally {
    page.off('console', onConsole);
    page.off('pageerror', onPageError);
  }
}

(async () => {
  fs.mkdirSync(screenshotDirectory, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    executablePath: chromePath,
    args: ['--no-sandbox'],
  });
  const results = [];
  const failures = [];

  try {
    for (const viewport of [...desktopViewports, mobileViewport]) {
      const context = await browser.newContext({ viewport });
      await context.addInitScript(() => {
        localStorage.setItem('qr_user', JSON.stringify({ id: 1, name: 'Wide Layout Test', email: 'test@example.com' }));
        sessionStorage.setItem('qr-drninhmai:intro:payload-pattern:v1', 'seen');
      });
      await context.route('**/api/**', fulfillApi);

      for (const route of routes) {
        const page = await context.newPage();
        try {
          results.push(await inspectRoute(page, route, viewport));
        } catch (error) {
          failures.push({ route, viewport: viewport.width, message: error.message });
        } finally {
          await page.close();
        }
      }

      await context.close();
    }
  } finally {
    await browser.close();
  }

  console.log(JSON.stringify({
    passed: failures.length === 0,
    routes: routes.length,
    checks: routes.length * 4,
    failures,
    results,
    screenshotDirectory,
  }, null, 2));

  if (failures.length) process.exitCode = 1;
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
