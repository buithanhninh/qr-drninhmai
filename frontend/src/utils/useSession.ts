'use client';
// useSession(): one subscription for every component that shows the session
// (localStorage + the 'storage' event for other tabs + our own change event + JWT expiry).

import { useEffect, useSyncExternalStore } from 'react';
import {
  GUEST_EXPIRED_KEY, GUEST_TOKEN_KEY, SESSION_CHANGE_EVENT, TOKEN_KEY, USER_KEY,
  getAccountToken, getGuestSessionState, readStorage, refreshSessionIfNeeded,
  type Session, type SessionUser,
} from './session';

const SERVER_SESSION: Session = { user: null, token: null, guest: 'none' };
let cachedKey = '';
let cachedSession: Session = SERVER_SESSION;

function getSessionSnapshot(): Session {
  const token = getAccountToken();
  const rawUser = token ? readStorage(USER_KEY) : null;
  const guest = getGuestSessionState();
  // Same inputs -> the same object, so useSyncExternalStore does not loop.
  const key = `${token ?? ''}\u0000${rawUser ?? ''}\u0000${guest}`;
  if (key === cachedKey) return cachedSession;
  let user: SessionUser | null = null;
  try {
    user = rawUser ? JSON.parse(rawUser) : null;
  } catch {
    user = null;
  }
  cachedKey = key;
  cachedSession = { user: user && token ? user : null, token: user ? token : null, guest };
  return cachedSession;
}

function subscribeSession(onChange: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || [TOKEN_KEY, USER_KEY, GUEST_TOKEN_KEY, GUEST_EXPIRED_KEY].includes(e.key)) onChange();
  };
  window.addEventListener('storage', onStorage);
  window.addEventListener(SESSION_CHANGE_EVENT, onChange);
  // Expiry is time based: re-check every minute.
  const timer = window.setInterval(onChange, 60_000);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(SESSION_CHANGE_EVENT, onChange);
    window.clearInterval(timer);
  };
}

/**
 * The current session, kept in sync across tabs and with token expiry.
 * Null user during server rendering / hydration. Also starts the sliding refresh.
 */
export function useSession(): Session {
  useEffect(() => {
    void refreshSessionIfNeeded();
  }, []);
  return useSyncExternalStore(subscribeSession, getSessionSnapshot, () => SERVER_SESSION);
}

