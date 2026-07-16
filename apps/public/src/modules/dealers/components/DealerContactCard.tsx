'use client';

import { useState } from 'react';
import type { DealerPublic } from '@cars/types';
import { Button, Badge, Card, CardBody } from '@/design-system';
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

export function DealerContactCard({ dealer }: Props) {
  const { t } = useI18n();
  const [revealed, setRevealed] = useState(false);

  const services = [
    dealer.offersFinancing && t('dealer.finance'),
    dealer.offersTradeIn   && t('dealer.tradeIn'),
    dealer.offersWarranty  && t('dealer.warranty'),
    dealer.offersTestDrive && t('dealer.testDrive'),
  ].filter(Boolean) as string[];

  return (
    <Card>
      <CardBody className="space-y-4">
        <h2 className="font-semibold text-gray-900">{t('dealer.contact')}</h2>

        {dealer.phone && (
          <div className="flex items-center gap-3 text-sm">
            <PhoneIcon size={16} className="shrink-0 text-gray-400" />
            <span className="text-gray-700">
              {revealed ? dealer.phone : obfuscatePhone(dealer.phone)}
            </span>
          </div>
        )}

        {dealer.contactEmail && (
          <div className="flex items-center gap-3 text-sm">
            <MailIcon size={16} className="shrink-0 text-gray-400" />
            <span className="break-all text-gray-700">
              {revealed ? dealer.contactEmail : obfuscateEmail(dealer.contactEmail)}
            </span>
          </div>
        )}

        {dealer.website && (
          <div className="flex items-center gap-3 text-sm">
            <GlobeIcon size={16} className="shrink-0 text-gray-400" />
            <a
              href={dealer.website.startsWith('http') ? dealer.website : `https://${dealer.website}`}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate text-primary-600 hover:underline"
            >
              {dealer.website}
            </a>
          </div>
        )}

        {dealer.whatsapp && (
          <div className="flex items-center gap-3 text-sm">
            <PhoneIcon size={16} className="shrink-0 text-gray-400" />
            {revealed ? (
              <a
                href={`https://wa.me/${dealer.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary-600 hover:underline"
              >
                {t('dealer.whatsapp')}: {dealer.whatsapp}
              </a>
            ) : (
              <span className="text-gray-700">{t('dealer.whatsapp.hidden')}</span>
            )}
          </div>
        )}

        {dealer.address && (
          <p className="text-sm text-gray-600">
            <span className="font-medium text-gray-700">{t('dealer.location')}: </span>
            {dealer.address}{dealer.city ? `, ${dealer.city}` : ''}
          </p>
        )}

        {dealer.workingHours && (
          <p className="text-sm text-gray-600">{dealer.workingHours}</p>
        )}

        {!revealed && (dealer.phone || dealer.contactEmail || dealer.whatsapp) && (
          <Button variant="secondary" size="sm" onClick={() => setRevealed(true)}>
            {t('dealer.show.contact')}
          </Button>
        )}

        {services.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-gray-50 pt-3">
            {services.map((label) => (
              <Badge key={label} variant="blue">{label}</Badge>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
