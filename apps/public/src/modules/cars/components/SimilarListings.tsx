import Link from 'next/link';
import type { Car, Page } from '@cars/types';
import { makeHubPath, modelHubPath } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';
import { CarCard } from './CarCard';
import { LISTING_CARD_GRID_CLASS } from './listingCardGrid';


async function fetchCars(query: Record<string, string>): Promise<Car[]> {
  const params = new URLSearchParams({ size: '8', sort: 'createdAt,desc', ...query });
  const page = await serverApiGet<Page<Car>>(`/cars?${params.toString()}`, {
    tags: [CACHE_TAGS.cars],
  });
  return page.content;
}

async function getSimilarCars(car: Car): Promise<Car[]> {
  const excludeId = car.id;
  const seen = new Set<number>([excludeId]);
  const results: Car[] = [];

  const add = (items: Car[]) => {
    for (const item of items) {
      if (results.length >= 4) break;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      results.push(item);
    }
  };

  try {
    if (car.model) {
      add(await fetchCars({ make: car.make, model: car.model }));
    }
    if (results.length < 4) {
      add(await fetchCars({ make: car.make }));
    }
  } catch (err) {
    console.error(`[similar-listings] failed to fetch similar cars for car #${excludeId}:`, err);
    return [];
  }

  return results;
}

interface SimilarListingsProps {
  car: Car;
}

export async function SimilarListings({ car }: SimilarListingsProps) {
  const t = await getServerT();

  const cars = await getSimilarCars(car);
  if (cars.length === 0) return null;

  const viewAllHref = car.model
    ? modelHubPath(car.make, car.model)
    : makeHubPath(car.make);

  return (
    <section className="mt-8 border-t border-gray-100 pt-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <h2 className="text-xl font-bold text-gray-900">{t('car.similar')}</h2>
        <Link
          href={viewAllHref}
          // text-primary-700 not -600: see docs/SEO_TODO.md's color-contrast note.
          className="relative shrink-0 text-sm font-medium text-primary-700 before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] hover:underline"
        >
          {t('car.similar.all')}
        </Link>
      </div>

      <ul className={LISTING_CARD_GRID_CLASS}>
        {cars.map((item) => (
          <li key={item.id} className="min-w-0 h-full">
            <CarCard car={item} />
          </li>
        ))}
      </ul>
    </section>
  );
}
