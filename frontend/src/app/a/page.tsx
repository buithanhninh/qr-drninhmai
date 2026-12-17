import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import StaticAppLinkClient from './StaticAppLinkClient';
import { appStoreUrl, detectPlatformFromUserAgent, isIosInAppBrowser, parseAndroidPackage, parseAppleId, playStoreUrl } from '@/utils/appLink';

// Static smart app link: /a?i=<appleId>&p=<androidPackage>
// Only store identifiers are accepted, so this page can never redirect to an arbitrary site.
// iPhone/Android are redirected on the server before any HTML is sent; everyone else gets
// the client page, which re-detects iPadOS and otherwise shows both store buttons.
export default async function StaticAppLinkPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const appleId = parseAppleId(first(query.i));
  const pkg = parseAndroidPackage(first(query.p));

  const userAgent = (await headers()).get('user-agent');
  const platform = detectPlatformFromUserAgent(userAgent);
  // Zalo/Facebook/... web views on iPhone cannot follow apps.apple.com into the App Store.
  if (platform === 'ios' && appleId) redirect(isIosInAppBrowser(userAgent) ? `/mo-app?i=${appleId}` : appStoreUrl(appleId));
  if (platform === 'android' && pkg) redirect(playStoreUrl(pkg));

  return <StaticAppLinkClient />;
}
