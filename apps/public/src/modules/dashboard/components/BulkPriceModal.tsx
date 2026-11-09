'use client';

import { useMemo, useState } from 'react';
import { Modal } from '@cars/ui/overlays';
import { Alert, Button, FilterPills, Input } from '@/design-system';
import { formatPrice } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import type { Car } from '@cars/types';

type Mode = 'PERCENT' | 'AMOUNT';

interface Props {
  open: boolean;
  cars: Car[];
  busy: boolean;
  onClose: () => void;
  onApply: (change: { mode: Mode; value: number }) => void;
}

/** Same rounding as the server (BulkListingService.nextPrice): whole units, half up. */
export function previewPrice(price: number, mode: Mode, value: number): number {
  const next = mode === 'PERCENT' ? price * (1 + value / 100) : price + value;
  return Math.round(next);
}

/** Bulk "change price": percent or amount, with old → new for every selected listing before applying. */
export function BulkPriceModal({ open, cars, busy, onClose, onApply }: Props) {
  const { t } = useI18n();
  const T = t as (key: string, params?: Record<string, string>) => string;
  const [mode, setMode] = useState<Mode>('PERCENT');
  const [raw, setRaw] = useState('');
  const value = Number(raw.replace(',', '.'));
  const valid = raw.trim() !== '' && Number.isFinite(value) && value !== 0;
  const rows = useMemo(
    () => cars.map((c) => ({ car: c, next: valid ? previewPrice(c.price, mode, value) : null })),
    [cars, mode, value, valid],
  );
  const anyBelowZero = rows.some((r) => r.next !== null && r.next <= 0);
  const anyLive = cars.some((c) => c.status !== 'DRAFT');

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('dash.bulk.priceTitle')}
      footer={(
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>{t('action.cancel')}</Button>
          <Button onClick={() => onApply({ mode, value })} disabled={!valid || anyBelowZero} isLoading={busy}>
            {t('dash.bulk.apply')}
          </Button>
        </div>
      )}
    >
      <div className="space-y-4">
        <FilterPills<Mode>
          options={[
            { value: 'PERCENT', label: t('dash.bulk.pricePercent') },
            { value: 'AMOUNT', label: t('dash.bulk.priceAmount') },
          ]}
          value={mode}
          onChange={setMode}
        />
        <Input
          label={t('dash.bulk.priceValue')}
          inputMode="decimal"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          hint={t('dash.bulk.priceHint')}
        />
        {anyLive && <Alert variant="info">{t('dash.bulk.priceReview')}</Alert>}
        {anyBelowZero && <Alert variant="error">{t('error.listing.bulk_price_invalid')}</Alert>}
        <ul className="max-h-64 divide-y divide-gray-50 overflow-y-auto rounded-lg border border-gray-100 text-sm" data-testid="bulk-price-preview">
          {rows.map(({ car, next }) => (
            <li key={car.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="truncate text-gray-700">{car.make} {car.model} {car.year}</span>
              <span className="shrink-0 tabular-nums text-gray-900">
                {next === null
                  ? formatPrice(car.price, car.priceCurrency ?? 'AZN')
                  : T('dash.bulk.priceFromTo', {
                      from: formatPrice(car.price, car.priceCurrency ?? 'AZN'),
                      to: formatPrice(next, car.priceCurrency ?? 'AZN'),
                    })}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
