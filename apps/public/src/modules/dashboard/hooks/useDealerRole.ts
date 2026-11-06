'use client';

import { useEffect, useState } from 'react';
import type { DealerTeamRole } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';

let cached: { at: number; role: DealerTeamRole } | null = null;
let inFlight: Promise<DealerTeamRole> | null = null;
const FRESH_MS = 30_000;

/** Forget the cached role (team changes, sign-out). */
export function invalidateDealerRole(): void {
  cached = null;
  inFlight = null;
}

/**
 * The signed-in person's role in their salon — only to hide buttons they cannot use; the server
 * checks every action again. `null` while loading (show nothing extra, never more).
 */
export function useDealerRole(): DealerTeamRole | null {
  const [role, setRole] = useState<DealerTeamRole | null>(
    cached && Date.now() - cached.at < FRESH_MS ? cached.role : null,
  );
  useEffect(() => {
    if (cached && Date.now() - cached.at < FRESH_MS) return;
    let cancelled = false;
    inFlight ??= dashboardApi.getTeam().then((team) => {
      cached = { at: Date.now(), role: team.myRole };
      return team.myRole;
    }).finally(() => { inFlight = null; });
    inFlight.then((r) => { if (!cancelled) setRole(r); }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);
  return role;
}

/** Owner and manager — delete, bulk, import, templates, salon profile. */
export function canManage(role: DealerTeamRole | null): boolean {
  return role === 'OWNER' || role === 'MANAGER';
}
