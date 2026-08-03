'use client';

import { useEffect, useRef } from 'react';
import { apiClient } from '@/shared/libs/api';

interface ViewCountBeaconProps {
  carId: number;
}

/**
 * Fire-and-forget view counter. The detail page's own data fetch is cached server-side
 * (see serverApiGet), so counting there would only count cache misses, not real visits —
 * this fires on every real mount instead, decoupled from that cache entirely.
 */
export function ViewCountBeacon({ carId }: ViewCountBeaconProps) {
  const firedForRef = useRef<number | null>(null);

  useEffect(() => {
    if (firedForRef.current === carId) return;
    firedForRef.current = carId;
    apiClient.post(`/cars/${carId}/view`).catch(() => {});
  }, [carId]);

  return null;
}
