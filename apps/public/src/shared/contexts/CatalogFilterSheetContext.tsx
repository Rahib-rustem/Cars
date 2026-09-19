'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

interface CatalogFilterSheetContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  activeCount: number;
  setActiveCount: (count: number) => void;
}

const CatalogFilterSheetContext = createContext<CatalogFilterSheetContextValue | null>(null);

/**
 * Lets the (globally-rendered) Navbar open the mobile filter sheet that CarFilters owns —
 * they're siblings in the tree (Navbar lives in the layout, CarFilters in the page), so the
 * open/close flag and the active-filter badge count have to live somewhere both can reach.
 */
export function CatalogFilterSheetProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [activeCount, setActiveCount] = useState(0);

  return (
    <CatalogFilterSheetContext.Provider value={{ open, setOpen, activeCount, setActiveCount }}>
      {children}
    </CatalogFilterSheetContext.Provider>
  );
}

export function useCatalogFilterSheet(): CatalogFilterSheetContextValue {
  const ctx = useContext(CatalogFilterSheetContext);
  if (!ctx) {
    throw new Error('useCatalogFilterSheet must be used within CatalogFilterSheetProvider');
  }
  return ctx;
}
