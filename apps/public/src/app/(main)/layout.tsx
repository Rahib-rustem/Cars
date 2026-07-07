import { Navbar } from '@/shared/components/layouts/Navbar';
import { Footer } from '@/shared/components/layouts/Footer';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
