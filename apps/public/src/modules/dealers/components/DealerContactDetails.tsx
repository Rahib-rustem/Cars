'use client';

import { useState } from 'react';
import { WhatsAppIcon } from '@/shared/components/WhatsAppIcon';
import type { DealerPublic } from '@cars/types';
import { Button } from '@/design-system';
import { PhoneIcon, MailIcon, GlobeIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

interface Props {
  dealer: DealerPublic;
}

function obfuscateEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '••••••';
  const visible = local.slice(0, 2);
  return `${visible}${'•'.repeat(Math.max(local.length - 2, 3))}@${domain}`;
}

function obfuscatePhone(phone: string): string {
  if (phone.length <= 6) return '••••••';
  return `${phone.slice(0, 4)}${'•'.repeat(phone.length - 7)}${phone.slice(-3)}`;
}

export function DealerContactDetails({ dealer }: Props) {
  const { t } = useI18n();
  const [revealed, setRevealed] = useState(false);

  const phone = dealer.phone?.trim();
  const whatsapp = dealer.whatsapp?.replace(/\D/g, '');
  const hasMobileActions = Boolean(phone || whatsapp);

  const hasContact = Boolean(dealer.phone || dealer.contactEmail || dealer.whatsapp);

  if (!hasContact && !dealer.website) return null;

  return (
    <>
      {hasMobileActions && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-gray-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-2px_12px_rgba(0,0,0,0.06)] lg:hidden">
          {phone && (
            <a href={`tel:${phone}`} className="flex min-h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg bg-primary-600 px-3 py-3 text-sm font-semibold text-white hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2">
              <PhoneIcon size={18} />
              {t('car.contact.call')}
            </a>
          )}
          {whatsapp && (
            <a href={`https://wa.me/${whatsapp}`} className="flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg bg-[#25D366] px-3 py-3 text-sm font-semibold text-white hover:bg-[#1FBA59] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2">
              <WhatsAppIcon />WhatsApp
            </a>
          )}
        </div>
      )}
      {hasMobileActions && (dealer.contactEmail || dealer.website) && (
        <div className="space-y-3 lg:hidden">
          {dealer.contactEmail && (
            <a href={`mailto:${dealer.contactEmail}`} className="flex min-h-11 items-center gap-3 text-sm text-gray-700 hover:text-primary-700">
              <MailIcon size={18} className="shrink-0 text-gray-400" />
              <span className="min-w-0 break-all">{dealer.contactEmail}</span>
            </a>
          )}
          {dealer.website && (
            <a href={dealer.website.startsWith('http') ? dealer.website : `https://${dealer.website}`} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-3 text-sm text-primary-700 hover:underline">
              <GlobeIcon size={18} className="shrink-0" />
              <span className="min-w-0 break-all">{dealer.website}</span>
            </a>
          )}
        </div>
      )}
    <section aria-labelledby="dealer-contact-heading" className={hasMobileActions ? "hidden min-w-0 space-y-4 lg:block" : "min-w-0 space-y-4"}>
      <h2 id="dealer-contact-heading" className="text-sm font-semibold text-gray-900">
        {t('dealer.contact')}
      </h2>
      <div className="space-y-4">
        {hasContact && !revealed && (
          <Button className="w-full" size="md" onClick={() => setRevealed(true)}>
            <span className="inline-flex items-center gap-2">
              <PhoneIcon size={16} />
              {t('dealer.show.phone')}
            </span>
          </Button>
        )}

        {dealer.phone && (
          <div className="flex items-start gap-3 text-sm">
            <PhoneIcon size={18} className="mt-0.5 shrink-0 text-primary-500" />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                {t('dash.salon.form.phone')}
              </p>
              {revealed ? (
                <a
                  href={`tel:${dealer.phone}`}
                  className="mt-0.5 block break-words text-base font-semibold text-gray-900 hover:text-primary-600"
                >
                  {dealer.phone}
                </a>
              ) : (
                <p className="mt-0.5 font-medium text-gray-500">{obfuscatePhone(dealer.phone)}</p>
              )}
            </div>
          </div>
        )}

        {dealer.whatsapp && (
          <div className="flex items-start gap-3 text-sm">
            <PhoneIcon size={18} className="mt-0.5 shrink-0 text-gray-400" />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                {t('dealer.whatsapp')}
              </p>
              {revealed ? (
                <a
                  href={`https://wa.me/${dealer.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 font-medium text-primary-600 hover:underline"
                >
                  {dealer.whatsapp}
                </a>
              ) : (
                <p className="mt-0.5 font-medium text-gray-500">{t('dealer.whatsapp.hidden')}</p>
              )}
            </div>
          </div>
        )}

        {dealer.contactEmail && (
          <div className="flex items-start gap-3 text-sm">
            <MailIcon size={18} className="mt-0.5 shrink-0 text-gray-400" />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                {t('auth.email')}
              </p>
              <p className="mt-0.5 break-all font-medium text-gray-800">
                {revealed ? dealer.contactEmail : obfuscateEmail(dealer.contactEmail)}
              </p>
            </div>
          </div>
        )}

        {dealer.website && (
          <div className="flex items-start gap-3 text-sm">
            <GlobeIcon size={18} className="mt-0.5 shrink-0 text-gray-400" />
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                {t('dealer.website')}
              </p>
              <a
                href={dealer.website.startsWith('http') ? dealer.website : `https://${dealer.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-0.5 block break-words font-medium text-primary-600 hover:underline"
              >
                {dealer.website}
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
    </>
  );
}
