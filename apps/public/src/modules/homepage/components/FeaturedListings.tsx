import Link from 'next/link';
import { apiClient } from '@/shared/libs/api';
import type { Car, Page } from '@cars/types';
import { CarCard } from '@/modules/cars/components/CarCard';
import { Button } from '@/design-system';

async function getFeaturedCars(): Promise<Car[]> {
  try {
    const res = await apiClient.get<Page<Car>>('/cars?size=8&sort=viewCount,desc');
    return res.data.content;
  } catch {
    return [];
  }
}

export async function FeaturedListings() {
  const cars = await getFeaturedCars();

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">Populyar elanlar</h2>
          <p className="mt-1 text-gray-500">Bu həftə ən çox baxılan avtomobillər</p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/elanlar">Hamısına bax →</Link>
        </Button>
      </div>

      {cars.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-gray-200 py-16 text-center">
          <p className="text-gray-400">Hələ elan yoxdur</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cars.map((car, index) => (
            <CarCard key={car.id} car={car} priority={index < 4} />
          ))}
        </div>
      )}
    </section>
  );
}
