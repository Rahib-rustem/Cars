'use client';

import type { ComponentProps } from 'react';
import { CustomsDutyBreakdownList as SharedCustomsDutyBreakdownList } from '@cars/ui/customs';
import { useI18n } from '@/shared/contexts/I18nContext';

/** The site's breakdown list — the shared one (`@cars/ui/customs`) with the site's translations. */
export function CustomsDutyBreakdownList(props: Omit<ComponentProps<typeof SharedCustomsDutyBreakdownList>, 't'>) {
  const { t } = useI18n();
  return <SharedCustomsDutyBreakdownList t={t} {...props} />;
}
