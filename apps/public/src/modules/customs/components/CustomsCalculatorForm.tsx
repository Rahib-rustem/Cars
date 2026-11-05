'use client';

import { useState } from 'react';
import type { CustomsDutyEstimate, CustomsDutyRequest, CustomsOrigin, FuelType, PriceCurrency } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { fuelTypeKey } from '@cars/shared';
import { Alert, Button, Input, RadioGroup, RadioGroupItem, Select } from '@/design-system';
import { InfoTooltip } from '@cars/ui/components';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient } from '@/shared/libs/api';
import { formatAzn } from '../lib/customsFormat';
import { CustomsDutyBreakdownList } from './CustomsDutyBreakdownList';

const FUEL_TYPES: FuelType[] = ['GASOLINE', 'DIESEL', 'HYBRID', 'PLUG_IN_HYBRID', 'ELECTRIC', 'LPG', 'CNG'];
const CURRENCIES: PriceCurrency[] = ['USD', 'EUR', 'AZN'];

interface FormValues {
  fuelType: FuelType | '';
  engineLitres: string;
  year: string;
  price: string;
  currency: PriceCurrency;
  /** '' until picked — like the government form, no default: it changes the import duty. */
  origin: CustomsOrigin | '';
}

type FieldErrors = Partial<Record<'fuelType' | 'engineLitres' | 'year' | 'price' | 'origin', string>>;

/** Builds the request or the per-field errors to show — engine size is optional only for EVs. */
export function toCustomsRequest(
  v: FormValues,
  currentYear: number,
): { request: CustomsDutyRequest } | { errors: FieldErrors } {
  const errors: FieldErrors = {};
  if (!v.fuelType) errors.fuelType = 'required';
  const year = Number(v.year);
  if (!Number.isInteger(year) || year < 1950 || year > currentYear + 1) errors.year = 'year';
  const price = Number(v.price.replace(/\s/g, '').replace(',', '.'));
  if (!Number.isFinite(price) || price <= 0) errors.price = 'positive';
  const litres = Number(v.engineLitres.replace(',', '.'));
  const hasEngine = v.engineLitres.trim() !== '' && Number.isFinite(litres) && litres > 0;
  if (v.engineLitres.trim() !== '' && (!hasEngine || litres > 10)) errors.engineLitres = 'engine';
  else if (!hasEngine && v.fuelType && v.fuelType !== 'ELECTRIC') errors.engineLitres = 'required';
  if (!v.origin) errors.origin = 'required';
  if (Object.keys(errors).length > 0) return { errors };
  return {
    request: {
      fuelType: v.fuelType as FuelType,
      engineSize: hasEngine ? Math.round(litres * 1000) : null,
      year,
      price,
      priceCurrency: v.currency,
      origin: v.origin as CustomsOrigin,
    },
  };
}

/** Anonymous calculator: every field typed by the visitor, no link to our vehicle catalog. */
export function CustomsCalculatorForm() {
  const { t } = useI18n();
  const currentYear = new Date().getFullYear();
  const [values, setValues] = useState<FormValues>({
    fuelType: '',
    engineLitres: '',
    year: '',
    price: '',
    currency: 'USD',
    origin: '',
  });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState<CustomsDutyEstimate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const set = (patch: Partial<FormValues>) => setValues((prev) => ({ ...prev, ...patch }));

  const fieldError = (field: keyof FieldErrors): string | undefined => {
    if (!fieldErrors[field]) return undefined;
    switch (field) {
      case 'fuelType':
        return t('listing.validation.fuelType');
      case 'price':
        return t('listing.validation.price');
      case 'year':
        return t('customs.form.error.year');
      case 'engineLitres':
        return t('customs.form.error.engineSize');
      case 'origin':
        return t('customs.form.error.origin');
    }
  };

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const built = toCustomsRequest(values, currentYear);
    if ('errors' in built) {
      setFieldErrors(built.errors);
      return;
    }
    setFieldErrors({});
    setError(null);
    setLoading(true);
    try {
      // Anonymous by design: never let a 401 bounce the visitor to /login.
      const response = await apiClient.post<CustomsDutyEstimate>('/customs/calculate', built.request, {
        skipAuthRedirect: true,
      });
      setResult(response.data);
    } catch (err) {
      setResult(null);
      const status = (err as { response?: { status?: number } })?.response?.status;
      // The visitor gets a friendly message; keep the real cause visible for debugging.
      console.error('[customs calculator] request failed', { status, err });
      const unavailable = t('error.customs.calculator_unavailable');
      // An auth error here can only mean a misconfigured/outdated backend — "please log in"
      // would be wrong for a public tool, so show the calculator-unavailable message instead.
      setError(status === 401 || status === 403 ? unavailable : getApiErrorMessage(err, unavailable, t));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-card">
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label={t('customs.form.fuelType')}
            placeholder={t('customs.form.fuelPlaceholder')}
            value={values.fuelType}
            onChange={(e) => set({ fuelType: e.target.value as FuelType | '' })}
            options={FUEL_TYPES.map((f) => ({ value: f, label: t(fuelTypeKey(f)) }))}
            error={fieldError('fuelType')}
          />
          <Input
            label={t('customs.form.engineSize')}
            inputMode="decimal"
            placeholder="2.0"
            value={values.engineLitres}
            onChange={(e) => set({ engineLitres: e.target.value })}
            hint={values.fuelType === 'ELECTRIC' ? t('customs.form.engineSizeHint') : undefined}
            error={fieldError('engineLitres')}
          />
          <Input
            label={t('customs.form.year')}
            inputMode="numeric"
            placeholder={String(currentYear - 3)}
            value={values.year}
            onChange={(e) => set({ year: e.target.value.replace(/\D/g, '').slice(0, 4) })}
            error={fieldError('year')}
          />
          {/* items-end: the price label can wrap to two lines on narrow columns; keep both inputs on one baseline. */}
          <div className="grid grid-cols-[1fr_6rem] items-end gap-2">
            <Input
              label={t('customs.form.price')}
              inputMode="decimal"
              placeholder="20000"
              value={values.price}
              onChange={(e) => set({ price: e.target.value })}
              error={fieldError('price')}
            />
            <Select
              label={t('customs.form.currency')}
              value={values.currency}
              onChange={(e) => set({ currency: e.target.value as PriceCurrency })}
              options={CURRENCIES.map((c) => ({ value: c, label: c }))}
            />
          </div>
        </div>
        {/* commerceType on the government form: free-trade origin zeroes the import duty. */}
        <div className="space-y-2">
          <p className="flex items-center gap-1 text-sm font-medium text-gray-700">
            {t('customs.form.origin')}
            <span className="text-red-500" aria-hidden>
              *
            </span>
            <InfoTooltip text={t('customs.form.originHint')} portal bubbleClassName="w-72" />
          </p>
          <RadioGroup
            name="origin"
            aria-label={t('customs.form.origin')}
            value={values.origin}
            onValueChange={(origin) => set({ origin: origin as CustomsOrigin })}
          >
            <RadioGroupItem value="OTHER" label={t('customs.form.origin.other')} />
            <RadioGroupItem value="FREE_TRADE" label={t('customs.form.origin.freeTrade')} />
          </RadioGroup>
          {fieldError('origin') ? <p className="text-xs text-red-600">{fieldError('origin')}</p> : null}
        </div>
        <Button type="submit" className="w-full sm:w-auto" disabled={loading}>
          {loading ? t('listing.customs.estimate.loading') : t('customs.form.submit')}
        </Button>
      </form>

      <section
        aria-live="polite"
        className="rounded-2xl border border-gray-100 bg-white p-5 shadow-card"
      >
        {error ? (
          <Alert variant="error">{error}</Alert>
        ) : result ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <h2 className="text-base font-semibold text-gray-900">{t('customs.estimate.label')}</h2>
              <span className="whitespace-nowrap text-xl font-bold tabular-nums text-gray-900">
                ≈ {formatAzn(result.totalAzn)}
              </span>
            </div>
            <CustomsDutyBreakdownList
              lineItems={result.lineItems}
              total={result.totalAzn}
              customsValue={result.customsValueAzn}
            />
            <p className="text-xs leading-snug text-gray-500">{t('customs.estimate.disclaimer')}</p>
          </div>
        ) : (
          <p className="text-sm text-gray-500">{t('customs.result.empty')}</p>
        )}
      </section>
    </div>
  );
}
