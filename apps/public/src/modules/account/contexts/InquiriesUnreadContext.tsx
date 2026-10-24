'use client';

import {
  createContext, useCallback, useContext, useEffect, useState, type ReactNode,
} from 'react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { inquiriesApi } from '../services/inquiriesApi';

const POLL_MS = 20_000;

interface InquiriesUnreadContextValue {
  unreadCount: number;
  refresh: () => void;
  /** Immediately drop the badge without waiting on the network round-trip. */
  decrementLocal: () => void;
}

const InquiriesUnreadContext = createContext<InquiriesUnreadContextValue | null>(null);

/** Shared unread-inquiries count for the account "Mesajlar" tab badge — a context so the
 * inquiries view can clear the badge the instant a thread is marked read, instead of waiting
 * for AccountTabs' own poll interval to catch up. */
export function InquiriesUnreadProvider({ children }: { children: ReactNode }) {
  const { isSessionReady: isAuthenticated } = useAuth(); // wait for the confirmed session
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(() => {
    if (!isAuthenticated) return;
    inquiriesApi.getUnreadCount().then(setUnreadCount).catch(() => null);
  }, [isAuthenticated]);

  const decrementLocal = useCallback(() => {
    setUnreadCount((c) => Math.max(0, c - 1));
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    refresh();
    const id = window.setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS); // paused in background tabs; focus re-syncs
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', refresh);
    };
  }, [isAuthenticated, refresh]);

  return (
    <InquiriesUnreadContext.Provider value={{ unreadCount, refresh, decrementLocal }}>
      {children}
    </InquiriesUnreadContext.Provider>
  );
}

export function useInquiriesUnread(): InquiriesUnreadContextValue {
  const ctx = useContext(InquiriesUnreadContext);
  if (!ctx) {
    throw new Error('useInquiriesUnread must be used within InquiriesUnreadProvider');
  }
  return ctx;
}
