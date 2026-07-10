'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Card, CardBody } from '@/design-system';
import { PhoneIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

interface Props {
  sellerName: string;
  sellerPhone: string | null;
  dealerSlug?: string | null;
  dealerVerified?: boolean | null;
}

function obfuscatePhone(phone: string): string {
  if (phone.length <= 6) return '••••••';
  return `${phone.slice(0, 4)}${'•'.repeat(Math.max(phone.length - 7, 3))}${phone.slice(-3)}`;
}

export function SellerContactCard({
  sellerName,
  sellerPhone,
  dealerSlug,
  dealerVerified,
}: Props) {
  const { t } = useI18n();
  const [revealed, setRevealed] = useState(false);

  return (
    <Card>
      <CardBody className="space-y-4">
        <div>
          <p className="text-xs text-gray-500">{t('car.seller')}</p>
          {dealerSlug ? (
            <Link
              href={`/dealers/${dealerSlug}`}
              className="font-medium text-primary-600 hover:underline"
            >
              {sellerName}
            </Link>
          ) : (
            <p className="font-medium text-gray-900">{sellerName}</p>
          )}
          {dealerVerified && (
            <p className="text-xs text-green-600">{t('common.verified.dealer')}</p>
          )}
        </div>

        {sellerPhone ? (
          <>
            <div className="flex items-center gap-3 text-sm">
              <PhoneIcon size={18} className="shrink-0 text-primary-600" />
              <span className="font-medium text-gray-900">
                {revealed ? sellerPhone : obfuscatePhone(sellerPhone)}
              </span>
            </div>

            {revealed ? (
              <a href={`tel:${sellerPhone}`} className="block">
                <Button className="w-full" size="lg">
                  {t('car.contact.call')}
                </Button>
              </a>
            ) : (
              <Button variant="secondary" className="w-full" onClick={() => setRevealed(true)}>
                {t('car.contact.showPhone')}
              </Button>
            )}
          </>
        ) : (
          <p className="text-sm text-gray-500">{t('car.contact.noPhone')}</p>
        )}
      </CardBody>
    </Card>
  );
}
