import { PATH_CUSTOMS_CALCULATOR, withLocale } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { CustomsCalculatorForm } from '../components/CustomsCalculatorForm';

const OFFICIAL_CALCULATOR_URL = 'https://e.customs.gov.az/for-individuals/calculator';

/**
 * Public "bringing a car into the country" page. The guide copy is server-rendered so it is
 * crawlable; only the calculator itself is a client island.
 */
export async function CustomsCalculatorView() {
  const locale = await getLocale();
  const t = await getServerT(locale);

  const depends = [
    t('customs.guide.depends.engine'),
    t('customs.guide.depends.age'),
    t('customs.guide.depends.fuel'),
    t('customs.guide.depends.value'),
  ];
  const steps = [
    t('customs.guide.step.documents'),
    t('customs.guide.step.declare'),
    t('customs.guide.step.pay'),
    t('customs.guide.step.register'),
  ];

  return (
    <div className="bg-gray-50">
      <div className="border-b border-gray-100 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          {/* «Ana səhifə › Kalkulyator» + its BreadcrumbList (2026-11-17; before: no trail) */}
          <Breadcrumbs
            items={[
              { label: t('nav.home'), href: withLocale(locale, '/') },
              { label: t('customs.page.title'), href: withLocale(locale, PATH_CUSTOMS_CALCULATOR) },
            ]}
            ariaLabel={t('nav.breadcrumb')}
            className="mb-5"
            showHomeIcon={false}
            moreLabel={t('nav.breadcrumbMore')}
          />
          <h1 className="text-2xl font-bold text-gray-900 sm:text-[1.75rem]">{t('customs.page.title')}</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-600">{t('customs.page.subtitle')}</p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        <CustomsCalculatorForm />

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">{t('customs.guide.title')}</h2>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-gray-100 bg-white p-5">
              <h3 className="text-sm font-semibold text-gray-900">{t('customs.guide.dependsTitle')}</h3>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-gray-600">
                {depends.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-gray-100 bg-white p-5">
              <h3 className="text-sm font-semibold text-gray-900">{t('customs.guide.stepsTitle')}</h3>
              <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-gray-600">
                {steps.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </div>
          </div>
          <p className="text-xs text-gray-500">
            <a
              href={OFFICIAL_CALCULATOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary-600 hover:underline"
            >
              {t('customs.guide.officialSource')}
            </a>
            {' · '}
            {t('customs.guide.notLegalAdvice')}
          </p>
        </section>
      </div>
    </div>
  );
}
