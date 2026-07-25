'use client';

import {
  PUBLIC_AI_FEATURES_ENABLED,
  PUBLIC_SHOWROOM_PROGRAM_ENABLED,
} from '@cars/shared/product';
import { useI18n } from '@/shared/contexts/I18nContext';

interface Feature {
  icon: string;
  title: string;
  desc: string;
}

export function WhyUs() {
  const { t } = useI18n();

  const features: Feature[] = [
    // TEMP: AI marketing paused — restore when PUBLIC_AI_FEATURES_ENABLED
    // { icon: '🤖', title: t('whyus.ai.title'), desc: t('whyus.ai.desc') },
    ...(PUBLIC_AI_FEATURES_ENABLED
      ? [{ icon: '🤖', title: t('whyus.ai.title'), desc: t('whyus.ai.desc') }]
      : []),
    // TEMP: showroom marketing paused — restore when PUBLIC_SHOWROOM_PROGRAM_ENABLED
    // { icon: '✅', title: t('whyus.verified.title'), desc: t('whyus.verified.desc') },
    ...(PUBLIC_SHOWROOM_PROGRAM_ENABLED
      ? [{ icon: '✅', title: t('whyus.verified.title'), desc: t('whyus.verified.desc') }]
      : [{ icon: '✅', title: t('whyus.safeChat.title'), desc: t('whyus.safeChat.desc') }]),
    { icon: '📹', title: t('whyus.video.title'), desc: t('whyus.video.desc') },
    { icon: '🔍', title: t('whyus.vin.title'), desc: t('whyus.vin.desc') },
    { icon: '💳', title: t('whyus.credit.title'), desc: t('whyus.credit.desc') },
    { icon: '🔔', title: t('whyus.notify.title'), desc: t('whyus.notify.desc') },
  ];

  return (
    <section className="bg-white py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">{t('whyus.section.title')}</h2>
          <p className="mt-2 text-gray-500">{t('whyus.section.subtitle')}</p>
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-xl border border-gray-100 bg-gray-50 p-6">
              <div className="text-3xl">{f.icon}</div>
              <h3 className="mt-3 font-semibold text-gray-900">{f.title}</h3>
              <p className="mt-1.5 text-sm text-gray-600">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
