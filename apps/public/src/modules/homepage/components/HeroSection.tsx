'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Select } from '@/design-system';
import { SearchIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

const POPULAR_MAKES = ['BMW', 'Mercedes-Benz', 'Toyota', 'Hyundai', 'Kia', 'Chevrolet', 'Volkswagen'];

export function HeroSection() {
  const router    = useRouter();
  const { t }     = useI18n();
  const [make, setMake]         = useState('');
  const [priceMax, setPriceMax] = useState('');

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (make)     params.set('make', make);
    if (priceMax) params.set('priceMax', priceMax);
    router.push(`/cars?${params.toString()}`);
  }

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary-600 to-primary-800 py-20 md:py-28">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute -right-20 -top-20 h-96 w-96 rounded-full bg-white" />
        <div className="absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-white" />
      </div>

      <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6">
        <h1 className="text-3xl font-bold text-white sm:text-5xl md:text-6xl">{t('hero.title')}</h1>
        <p className="mt-4 text-lg text-primary-100 sm:text-xl">{t('hero.subtitle')}</p>

        <form noValidate onSubmit={handleSearch} className="mx-auto mt-10 max-w-2xl rounded-2xl bg-white p-4 shadow-modal">
          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              options={[
                { value: '', label: t('hero.search.all.makes') },
                ...POPULAR_MAKES.map((m) => ({ value: m, label: m })),
              ]}
              value={make}
              onChange={(e) => setMake(e.target.value)}
              placeholder={t('car.make')}
            />
            <Input
              type="number"
              placeholder={t('hero.search.max.price')}
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
            />
            <Button type="submit" size="md" leftIcon={<SearchIcon size={16} />} className="w-full">
              {t('action.search')}
            </Button>
          </div>
        </form>

        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {POPULAR_MAKES.slice(0, 5).map((m) => (
            <Button
              key={m}
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/cars?make=${m}`)}
              className="rounded-full bg-white/20 text-white hover:bg-white/30 backdrop-blur-sm"
            >
              {m}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
