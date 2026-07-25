import type { Metadata } from 'next';
import { DashboardShell } from '@/modules/dashboard/components/DashboardShell';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
