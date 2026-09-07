'use client';

import { useEffect, useMemo, useState } from 'react';
import type { VehicleMake } from '@cars/types';
import { ChipMultiSelect } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '../services/vehicleCatalogApi';

interface Props {
  value: string[];
  onChange: (makes: string[]) => void;
  disabled?: boolean;
  label?: string;
  hint?: string;
}

export function MakeMultiChipPicker({
  value,
  onChange,
  disabled = false,
  label,
  hint,
}: Props) {
  const { t } = useI18n();
  const [popular, setPopular] = useState<VehicleMake[]>([]);
  const [other, setOther] = useState<VehicleMake[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    vehicleCatalogApi.groupedMakes()
      .then((res) => {
        if (cancelled) return;
        setPopular(res.data.popular ?? []);
        setOther(res.data.other ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setPopular([]);
          setOther([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const options = useMemo(
    () =>
      [...popular, ...other].map((make) => ({
        value: make.name,
        label: make.name,
        logoUrl: make.logoUrl,
      })),
    [popular, other],
  );

  return (
    <ChipMultiSelect
      label={label ?? t('business.makes')}
      hint={hint ?? t('business.makesHint')}
      placeholder={t('business.makesSearchPlaceholder')}
      emptyMessage={t('common.noResults')}
      options={options}
      value={value}
      onChange={onChange}
      loading={loading}
      disabled={disabled}
    />
  );
}
