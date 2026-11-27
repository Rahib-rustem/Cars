'use client';

import { Alert, Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

interface Props {
  message: string;
  onRetry: () => void;
}

/**
 * A listings page that did not load: the reason and a way to try again. Before 2026-11-26 (R6)
 * the seller's and the dealer's lists showed only «Xəta baş verdi» — no cause, no retry, nothing
 * logged — when the request got no answer.
 *
 * @param message what went wrong (the server's own message, or account.listings.loadFailed)
 * @param onRetry reloads the same page of the list
 * @example <ListingsLoadError message={errorMessage} onRetry={loadListings} />
 */
export function ListingsLoadError({ message, onRetry }: Props) {
  const { t } = useI18n();
  return (
    <Alert variant="error">
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
        <span>{message}</span>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          {t('action.retry')}
        </Button>
      </div>
    </Alert>
  );
}
