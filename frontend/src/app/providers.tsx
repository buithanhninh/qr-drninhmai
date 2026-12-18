'use client';

// Google Identity Services is no longer mounted for the whole site: the components that need it
// (GoogleSignIn, useGoogleAccess) load it on demand through '@/utils/gsi'.
export function Providers({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
