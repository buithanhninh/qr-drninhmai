'use client';
import { useMemo, useSyncExternalStore } from 'react';
import { AppLinkLanding, type AppLinkTargets } from '@/components/AppLinkLanding';
import { appStoreUrl, parseAndroidPackage, parseAppleId, playStoreUrl } from '@/utils/appLink';

const subscribeNoop = () => () => {};

// Client fallback for /a: reached only when the server could not tell the OS from the
// User-Agent (desktop, iPadOS 13+ reporting as Mac). Re-detects with touch support.
export default function StaticAppLinkClient() {
  // null during SSR/hydration, the query string afterwards.
  const search = useSyncExternalStore<string | null>(subscribeNoop, () => window.location.search, () => null);

  const targets = useMemo<AppLinkTargets | null>(() => {
    if (search === null) return null;
    const params = new URLSearchParams(search);
    const appleId = parseAppleId(params.get('i'));
    const pkg = parseAndroidPackage(params.get('p'));
    if (!appleId && !pkg) return null;
    return {
      iosUrl: appleId ? appStoreUrl(appleId) : null,
      androidUrl: pkg ? playStoreUrl(pkg) : null,
    };
  }, [search]);

  return <AppLinkLanding targets={targets} loading={search === null} error={search !== null && !targets} />;
}
