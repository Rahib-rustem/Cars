'use client';

import { useState } from 'react';
import { Button, Input, Textarea, Alert } from '@cars/ui/components';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient } from '@/shared/libs/api';
import { AsyncStatus } from '@cars/types';

interface Props {
  listingId: number;
}

export function InquiryForm({ listingId }: Props) {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');

  function set(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(AsyncStatus.LOADING);
    setError('');
    try {
      await apiClient.post(`/cars/${listingId}/inquiries`, {
        contactName: form.name,
        contactEmail: form.email,
        contactPhone: form.phone || undefined,
        message: form.message,
      });
      setStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
      setStatus(AsyncStatus.ERROR);
    }
  }

  if (status === AsyncStatus.SUCCESS) {
    return (
      <Alert variant="success">
        <p className="font-medium">{t('inquiry.success.title')}</p>
        <p className="text-sm">{t('inquiry.success.desc')}</p>
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <h3 className="font-semibold text-gray-900">{t('inquiry.seller')}</h3>

      <Input label={t('inquiry.name')} value={form.name} onChange={set('name')} required />
      <Input label={t('inquiry.email')} type="email" value={form.email} onChange={set('email')} required />
      <Input label={t('inquiry.phone')} type="tel" value={form.phone} onChange={set('phone')} />
      <Textarea label={t('inquiry.message')} value={form.message} onChange={set('message')} rows={4} required />

      {error && <Alert variant="error">{error}</Alert>}

      <Button type="submit" isLoading={status === AsyncStatus.LOADING}>
        {t('inquiry.send')}
      </Button>
    </form>
  );
}
