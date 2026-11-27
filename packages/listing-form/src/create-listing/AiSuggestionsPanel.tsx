'use client';

import { SparkleIcon } from '@cars/ui/icons';
import { Button } from '@cars/ui';
import type { ListingSuggestions } from '@cars/shared/listing-suggestions';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { formatPrice } from '@cars/shared';

interface Props {
  suggestions: ListingSuggestions;
  onApply: (patch: Partial<ListingSuggestions>) => void;
}

export function AiSuggestionsPanel({ suggestions, onApply }: Props) {
  const { t } = useListingFormI18n();
  const hasAny =
    suggestions.priceMin ||
    suggestions.fuelType ||
    suggestions.transmission ||
    suggestions.description;

  if (!hasAny) return null;

  return (
    <div className="rounded-xl border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-4">
      <div className="mb-3 flex items-center gap-2">
        <SparkleIcon size={18} className="text-violet-600" />
        <p className="text-sm font-semibold text-violet-900">{t('listing.ai.title')}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.priceMin != null && suggestions.priceMax != null && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => onApply({ priceMin: suggestions.priceMin, priceMax: suggestions.priceMax })}
          >
            {t('listing.ai.price', {
              min: formatPrice(suggestions.priceMin),
              max: formatPrice(suggestions.priceMax),
            })}
          </Button>
        )}
        {suggestions.fuelType && (
          <Button type="button" size="sm" variant="secondary" onClick={() => onApply({ fuelType: suggestions.fuelType })}>
            {t('listing.ai.fuel')}
          </Button>
        )}
        {suggestions.transmission && (
          <Button type="button" size="sm" variant="secondary" onClick={() => onApply({ transmission: suggestions.transmission })}>
            {t('listing.ai.transmission')}
          </Button>
        )}
        {suggestions.description && (
          <Button type="button" size="sm" variant="secondary" onClick={() => onApply({ description: suggestions.description })}>
            {t('listing.ai.description')}
          </Button>
        )}
      </div>
      <p className="mt-2 text-xs text-violet-700/70">{t('listing.ai.hint')}</p>
    </div>
  );
}
