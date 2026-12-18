import { cache } from 'react';
import type { VCardContent } from '@/utils/vcard';

const BACKEND_URL = process.env.BACKEND_URL
  ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : 'http://backend:8080');

/** Content of an active dynamic vCard, or null when the code does not exist / is disabled. */
export const getCard = cache(async (shortCode: string): Promise<VCardContent | null> => {
  if (!/^[\w-]{1,64}$/.test(shortCode)) return null;
  try {
    const res = await fetch(`${BACKEND_URL}/api/q/data/${encodeURIComponent(shortCode)}`, { cache: 'no-store' });
    if (!res.ok) return null;
    let data: unknown = await res.json();
    if (typeof data === 'string') data = JSON.parse(data);
    return data && typeof data === 'object' ? (data as VCardContent) : null;
  } catch {
    return null;
  }
});
