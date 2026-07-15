import { Navbar } from '@/shared/components/layouts/Navbar';
import { Footer } from '@/shared/components/layouts/Footer';
import { NotFoundView } from '@/modules/info/views/NotFoundView';

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <NotFoundView />
      </main>
      <Footer />
    </>
  );
}
