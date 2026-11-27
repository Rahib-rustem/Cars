'use client';

import { Input, cn } from '@cars/ui';
import { useListingFormI18n } from '../env/ListingFormEnv';
import {
  formatAzPhoneDisplay,
  normalizeAzPhone,
  parseAzPhoneInput,
  type ListingFormState,
} from './listingFormSchema';

interface Props {
  form: ListingFormState;
  errors: string[];
  onChange: (patch: Partial<ListingFormState>) => void;
  className?: string;
  /** Show verified check when phone matches authenticated account phone. */
  verifiedPhone?: string | null;
  /** Dealer listings show the verified company name + phone here — never free-text fields the
   * dealer could swap per listing (backend forces both server-side either way; this just keeps
   * the form honest about it instead of showing inputs that look editable but aren't). */
  dealerLocked?: boolean;
}

/** Listing contact — name + phone only (email lives optionally in cabinet profile). */
export function ListingContactFields({
  form,
  errors,
  onChange,
  className,
  verifiedPhone,
  dealerLocked = false,
}: Props) {
  const { t } = useListingFormI18n();
  const phoneVerified =
    Boolean(verifiedPhone) &&
    normalizeAzPhone(form.contactPhone) === normalizeAzPhone(verifiedPhone ?? '');

  return (
    <div className={cn('space-y-4', className)}>
      <div>
        <h3 className="text-base font-semibold text-gray-900">{t('listing.contact.title')}</h3>
        <p className="mt-1 text-xs text-gray-500">{t('listing.contact.hint')}</p>
      </div>

      <Input
        label={`${t('listing.contact.name')} *`}
        value={form.contactName}
        onChange={(e) => onChange({ contactName: e.target.value })}
        error={
          errors.includes('contactNameProfane')
            ? t('listing.validation.contactNameProfane')
            : errors.includes('contactName')
              ? t('listing.validation.contactName')
              : undefined
        }
        autoComplete="name"
        disabled={dealerLocked}
        hint={dealerLocked ? t('listing.contact.name.dealerLocked') : undefined}
      />

      <div className="relative">
        <Input
          label={`${t('listing.contact.phone')} *`}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder={t('listing.contact.phone.placeholder')}
          hint={
            dealerLocked
              ? t('listing.contact.name.dealerLocked')
              : errors.includes('contactPhone') || !t('listing.contact.phone.hint')
                ? undefined
                : t('listing.contact.phone.hint')
          }
          value={formatAzPhoneDisplay(form.contactPhone)}
          onChange={(e) => onChange({ contactPhone: parseAzPhoneInput(e.target.value) })}
          error={errors.includes('contactPhone') ? t('listing.validation.contactPhone') : undefined}
          className={cn(phoneVerified && 'pr-9')}
          disabled={dealerLocked}
        />
        {phoneVerified ? (
          <span
            className="pointer-events-none absolute right-3 top-9 text-sky-700"
            aria-hidden
          >
            ✓
          </span>
        ) : null}
      </div>
    </div>
  );
}
