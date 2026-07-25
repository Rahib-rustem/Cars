import { Navbar } from '@/shared/components/layouts/Navbar';
import { Footer } from '@/shared/components/layouts/Footer';
import { SkipToContent } from '@/shared/components/layouts/SkipToContent';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SkipToContent />
      <Navbar />
      <main id="main-content" className="flex-1" tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </>
  );
}
