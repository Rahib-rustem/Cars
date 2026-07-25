'use client';

import dynamic from 'next/dynamic';
import type { ComponentProps } from 'react';
import { CarFiltersSkeleton } from './CarFiltersSkeleton';

const CarFilters = dynamic(
  () => import('./CarFilters').then((m) => m.CarFilters),
  {
    ssr: true,
    loading: () => <CarFiltersSkeleton />,
  },
);

/** Code-split filters off the critical JS path; SSR HTML still ships for FCP. */
export function CarFiltersLazy(props: ComponentProps<typeof CarFilters>) {
  return <CarFilters {...props} />;
}
