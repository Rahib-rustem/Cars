import { getServerT } from '@/shared/i18n/getServerT';

/**
 * Avto xidmətlər kateqoriya tab-ları. Hələlik yalnız "Avtosalon" aktivdir; qalan 3
 * kateqoriya "tezliklə" ilə passivdir (tunel.az strukturu). İkinci real kateqoriya
 * çıxanda buraya route/filter əlavə olunur.
 */
export async function AutoServicesTabs() {
  const t = await getServerT();
  const soon = t('business.activity.comingSoon');

  const tabs = [
    { key: 'showroom', label: t('business.type.showroom'), active: true },
    { key: 'store', label: t('business.activity.store'), active: false },
    { key: 'service', label: t('business.activity.service'), active: false },
    { key: 'rental', label: t('business.activity.rental'), active: false },
  ];

  return (
    <div
      role="tablist"
      aria-label={t('autoServices.title')}
      className="flex gap-1 overflow-x-auto border-b border-gray-200"
    >
      {tabs.map((tab) => (
        <span
          key={tab.key}
          role="tab"
          aria-selected={tab.active}
          aria-disabled={!tab.active || undefined}
          className={
            tab.active
              ? 'shrink-0 border-b-2 border-primary-600 px-4 py-2.5 text-sm font-semibold text-primary-700'
              : 'shrink-0 cursor-default px-4 py-2.5 text-sm font-medium text-gray-400'
          }
        >
          {tab.label}
          {!tab.active && (
            <span className="ml-1.5 text-[10px] uppercase tracking-wide text-gray-300">
              {soon}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}
