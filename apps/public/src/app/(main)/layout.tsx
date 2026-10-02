import { Suspense } from 'react';
import { Navbar } from '@/shared/components/layouts/Navbar';
import { Footer } from '@/shared/components/layouts/Footer';
import { SkipToContent } from '@/shared/components/layouts/SkipToContent';
import { BottomNav, BottomNavSpacer } from '@/shared/components/layouts/BottomNav';

function FooterFallback() {
  return <footer className="min-h-[12rem] border-t border-gray-100 bg-white" aria-hidden />;
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipToContent />
      <Navbar />
      <main id="main-content" className="flex-1" tabIndex={-1}>
        {children}
      </main>
      <BottomNavSpacer />
      <Suspense fallback={<FooterFallback />}>
        <Footer />
      </Suspense>
      <BottomNav />
    </>
  );
}
