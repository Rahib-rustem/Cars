import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-1">
            <span className="text-lg font-bold text-primary-600">Cars</span>
            <span className="text-lg font-bold text-gray-900">.az</span>
          </div>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link href="/cars" className="text-sm text-gray-500 hover:text-gray-700">Elanlar</Link>
            <Link href="/dealers" className="text-sm text-gray-500 hover:text-gray-700">Salonlar</Link>
            <Link href="/about" className="text-sm text-gray-500 hover:text-gray-700">Haqqımızda</Link>
            <Link href="/contact" className="text-sm text-gray-500 hover:text-gray-700">Əlaqə</Link>
          </nav>
          <p className="text-sm text-gray-400">© {new Date().getFullYear()} Cars.az</p>
        </div>
      </div>
    </footer>
  );
}
