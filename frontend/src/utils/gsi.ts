'use client';
// Google Identity Services, loaded only by the components that need it (the sign-in button,
// One Tap, Drive / Gmail permission popups) instead of on every page of the site.

import { useCallback, useEffect, useEffectEvent, useRef, useSyncExternalStore } from 'react';
import type {
  GsiButtonConfiguration,
  IdConfiguration,
  MomentListener,
  NonOAuthError,
  OverridableTokenClientConfig,
  TokenClientConfig,
  TokenResponse,
} from '@react-oauth/google';

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID
  ?? '192344163070-p6hkdapeaebe66u9jk6sbd3d50qm9ft5.apps.googleusercontent.com';

const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
const SCRIPT_ID = 'google-identity-services';

export interface GoogleAccounts {
  id: {
    initialize(config: IdConfiguration): void;
    renderButton(parent: HTMLElement, options: GsiButtonConfiguration): void;
    prompt(listener?: MomentListener): void;
    cancel(): void;
    disableAutoSelect(): void;
  };
  oauth2: {
    initTokenClient(config: TokenClientConfig): { requestAccessToken(override?: OverridableTokenClientConfig): void };
  };
}

/** `google.accounts` once the script has run on this page, else null. */
export function getGoogleAccounts(): GoogleAccounts | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { google?: { accounts?: GoogleAccounts } }).google?.accounts ?? null;
}

let loading: Promise<GoogleAccounts> | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function markLoaded() {
  if (loaded) return;
  loaded = true;
  listeners.forEach(listener => listener());
}

/** Injects the GSI script once per page; resolves when `google.accounts` is ready. */
export function loadGoogleIdentity(): Promise<GoogleAccounts> {
  const ready = getGoogleAccounts();
  if (ready?.id && ready.oauth2) {
    markLoaded();
    return Promise.resolve(ready);
  }
  loading ??= new Promise<GoogleAccounts>((resolve, reject) => {
    let script = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = SCRIPT_ID;
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener('load', () => {
      const accounts = getGoogleAccounts();
      if (accounts) {
        markLoaded();
        resolve(accounts);
      } else {
        reject(new Error('Google Identity Services unavailable'));
      }
    }, { once: true });
    script.addEventListener('error', () => {
      // Allow a later attempt (e.g. after the network comes back).
      script?.remove();
      loading = null;
      reject(new Error('Google Identity Services failed to load'));
    }, { once: true });
  });
  return loading;
}

/** Signs the browser out of One Tap auto-select (if GSI was loaded on this page). */
export function disableGoogleAutoSelect() {
  getGoogleAccounts()?.id.disableAutoSelect();
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  loadGoogleIdentity().catch(() => { /* the component keeps showing its fallback */ });
  return () => { listeners.delete(onChange); };
}

/** True once GSI is ready. Mounting a component that calls this starts the download. */
export function useGoogleIdentity(): boolean {
  return useSyncExternalStore(subscribe, () => loaded, () => false);
}

type ImplicitOptions = {
  scope: string;
  include_granted_scopes?: boolean;
  onSuccess: (response: TokenResponse) => void;
  onError?: (error: Pick<TokenResponse, 'error' | 'error_description' | 'error_uri'> | NonOAuthError) => void;
};

/**
 * Drop-in replacement for @react-oauth/google's implicit-flow `useGoogleLogin` that needs no
 * GoogleOAuthProvider: returns a function that opens Google's permission popup.
 * Call the returned function from a click handler so the popup is not blocked.
 */
export function useGoogleLogin({ scope, include_granted_scopes, onSuccess, onError }: ImplicitOptions) {
  const ready = useGoogleIdentity();
  const clientRef = useRef<ReturnType<GoogleAccounts['oauth2']['initTokenClient']> | null>(null);

  const handleSuccess = useEffectEvent((response: TokenResponse) => onSuccess(response));
  const handleError = useEffectEvent((error: Parameters<NonNullable<ImplicitOptions['onError']>>[0]) => onError?.(error));

  useEffect(() => {
    const accounts = getGoogleAccounts();
    if (!ready || !accounts) return;
    clientRef.current = accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: `openid profile email ${scope}`,
      include_granted_scopes,
      callback: response => {
        if (response.error) handleError(response);
        else handleSuccess(response);
      },
      // Closing the popup is not an error worth showing; failing to open it is.
      error_callback: error => {
        if (error.type === 'popup_failed_to_open') handleError(error);
      },
    });
    return () => { clientRef.current = null; };
  }, [ready, scope, include_granted_scopes]);

  return useCallback(() => {
    if (clientRef.current) {
      clientRef.current.requestAccessToken();
      return;
    }
    onError?.({ type: 'unknown' } as NonOAuthError);
  }, [onError]);
}
