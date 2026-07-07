'use client';

import { ConfirmProvider, ToastProvider } from '@cars/ui/overlays';

export function OverlaysProvider({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>{children}</ConfirmProvider>
    </ToastProvider>
  );
}
