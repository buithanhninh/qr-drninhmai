'use client';
import { useMemo, useSyncExternalStore } from 'react';
import { AppLinkLanding, type AppLinkTargets } from '@/components/AppLinkLanding';
import { appStoreUrl, parseAndroidPackage, parseAppleId, playStoreUrl } from '@/utils/appLink';

const subscribeNoop = () => () => {};

// Static smart app link: /a?i=<appleId>&p=<androidPackage>
// Only store identifiers are accepted, so this page can never redirect to an arbitrary site.
export default function StaticAppLinkPage() {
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
