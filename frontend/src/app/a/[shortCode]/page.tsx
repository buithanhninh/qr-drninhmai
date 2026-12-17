'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { AppLinkLanding, type AppLinkTargets } from '@/components/AppLinkLanding';

// Dynamic smart app link landing page. The backend redirect (/api/q/{code})
// already forwards iOS/Android visitors straight to the store; it sends
// everyone else (desktop, iPadOS reporting as Mac, unknown UA) here.
export default function DynamicAppLinkPage() {
  const params = useParams();
  const shortCode = typeof params.shortCode === 'string' ? params.shortCode : '';
  const [targets, setTargets] = useState<AppLinkTargets | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!shortCode) return;
    fetch(`/api/q/data/${encodeURIComponent(shortCode)}`)
      .then(res => {
        if (!res.ok) throw new Error('Not found');
        return res.json();
      })
      .then(json => {
        setTargets({
          iosUrl: json?.iosUrl ?? null,
          androidUrl: json?.androidUrl ?? null,
          fallbackUrl: json?.fallbackUrl ?? json?.url ?? null,
          appName: json?.appName ?? null,
        });
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [shortCode]);

  return <AppLinkLanding targets={targets} loading={loading} error={error} />;
}
