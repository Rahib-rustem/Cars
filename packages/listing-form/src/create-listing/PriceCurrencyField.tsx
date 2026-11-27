'use client';

import type { PriceCurrency } from '@cars/types';
import { Button, Input, cn } from '@cars/ui';
import { formatGroupedDigits, parseGroupedDigits } from '@cars/shared';
import { useListingFormI18n } from '../env/ListingFormEnv';

const CURRENCIES: PriceCurrency[] = ['AZN', 'USD', 'EUR'];

interface Props {
  price: string;
  currency: PriceCurrency;
  error?: string;
  onPriceChange: (price: string) => void;
  onCurrencyChange: (currency: PriceCurrency) => void;
  className?: string;
  /** Defaults to the listing price label; reused for other amounts (e.g. shipping cost). */
  label?: string;
  /** Keep the label for screen readers only, when the surrounding UI already names the field. */
  hideLabel?: boolean;
  placeholder?: string;
}

/** Price input with currency control overlaid on the right side of the field. */
export function PriceCurrencyField({
  price,
  currency,
  error,
  onPriceChange,
  onCurrencyChange,
  className,
  label,
  hideLabel = false,
  placeholder = '25000',
}: Props) {
  const { t } = useListingFormI18n();

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <p className={hideLabel ? 'sr-only' : 'text-sm font-medium text-gray-700'}>{label ?? t('car.price')}</p>
      <div className="relative">
        <Input
          type="text"
          inputMode="numeric"
          placeholder={formatGroupedDigits(placeholder)}
          aria-label={label ?? t('car.price')}
          value={formatGroupedDigits(price)}
          onChange={(e) => onPriceChange(parseGroupedDigits(e.target.value))}
          error={error}
          className="pr-[9.75rem]"
        />
        <div
          className="absolute right-1.5 top-0 z-10 flex h-10 items-center"
          role="group"
          aria-label={t('car.currency')}
        >
          <div className="inline-flex rounded-md border border-gray-200 bg-gray-50 p-0.5 shadow-sm">
            {CURRENCIES.map((code) => (
              <Button
                key={code}
                type="button"
                size="sm"
                variant={currency === code ? 'primary' : 'ghost'}
                className={cn(
                  'h-7 min-w-[2.75rem] px-1.5 text-[11px] font-semibold',
                  currency !== code && 'text-gray-600 hover:bg-white',
                )}
                onClick={() => onCurrencyChange(code)}
              >
                {t(`car.currency.${code}`)}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
