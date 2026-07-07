'use client';

import { useEffect, useState } from 'react';
import { Button, Input, Textarea, Alert, PageLoader, Card, CardBody, CitySelect } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { AsyncStatus } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import type { Dealer } from '@cars/types';

export function AccountView() {
  const { t }    = useI18n();
  const { user } = useAuth();
  const loadCities = useLoadCities();

  const [profile, setProfile]       = useState<Dealer | null>(null);
  const [loadError, setLoadError]   = useState(false);
  const [loading, setLoading]       = useState(true);

  // Profile form
  const [profileStatus, setProfileStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [profileError, setProfileError]   = useState('');
  const [form, setForm] = useState({
    description: '', website: '', address: '', city: '', phone: '', whatsapp: '', workingHours: '',
  });

  // Password form
  const [pwStatus, setPwStatus]   = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [pwError, setPwError]     = useState('');
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });

  useEffect(() => {
    dashboardApi.getMyProfile()
      .then((d) => {
        setProfile(d);
        setForm({
          description:  d.description  ?? '',
          website:      d.website      ?? '',
          address:      d.address      ?? '',
          city:         d.city         ?? '',
          phone:        d.phone        ?? '',
          whatsapp:     d.whatsapp     ?? '',
          workingHours: d.workingHours ?? '',
        });
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileStatus(AsyncStatus.LOADING);
    setProfileError('');
    try {
      const updated = await dashboardApi.updateProfile(form);
      setProfile(updated);
      setProfileStatus(AsyncStatus.SUCCESS);
    } catch {
      setProfileError(t('common.error'));
      setProfileStatus(AsyncStatus.ERROR);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pw.next !== pw.confirm) { setPwError(t('auth.error.password.match')); return; }
    if (pw.next.length < 8)     { setPwError(t('auth.error.password.min'));   return; }
    setPwStatus(AsyncStatus.LOADING);
    setPwError('');
    try {
      await dashboardApi.changePassword({ currentPassword: pw.current, newPassword: pw.next });
      setPwStatus(AsyncStatus.SUCCESS);
      setPw({ current: '', next: '', confirm: '' });
    } catch {
      setPwError(t('common.error'));
      setPwStatus(AsyncStatus.ERROR);
    }
  }

  if (loading) return <PageLoader />;
  if (loadError) return <Alert variant="error">{t('common.noData')}</Alert>;

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-gray-900">{t('dash.account')}</h1>

      {/* Read-only identity */}
      <Card>
        <CardBody>
          <h2 className="mb-4 font-semibold text-gray-900">{t('auth.name.first')} &amp; {t('auth.email')}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs text-gray-400">{t('auth.name.first')}</p>
              <p className="font-medium text-gray-900">{user?.firstName}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">{t('auth.name.last')}</p>
              <p className="font-medium text-gray-900">{user?.lastName}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">{t('auth.email')}</p>
              <p className="font-medium text-gray-900">{user?.email}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">{t('dealer.title')}</p>
              <p className="font-medium text-gray-900">
                {profile?.companyName}
                {profile?.verified && (
                  <span className="ml-2 text-sm text-green-600">{t('common.verified')}</span>
                )}
              </p>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Dealer profile form */}
      <Card>
        <CardBody>
          <h2 className="mb-4 font-semibold text-gray-900">{t('dealer.title')} profili</h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t('dealer.contact')} value={form.phone}    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}    placeholder="+994 50 000 0000" />
              <Input label="WhatsApp"             value={form.whatsapp} onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))} placeholder="+994 50 000 0000" />
              <Input label={t('dealer.location')} value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}  placeholder="Ünvan" />
              <CitySelect
                label={t('car.location')}
                value={form.city}
                onChange={(city) => setForm((f) => ({ ...f, city }))}
                loadCities={loadCities}
                placeholder={t('admin.dealers.selectCity')}
                searchPlaceholder={t('action.search')}
                emptyMessage={t('admin.cars.citiesLoadError')}
              />
              <Input label={t('dealer.website')}  value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}  placeholder="https://salon.az" className="sm:col-span-2" />
              <Input label="İş saatları"          value={form.workingHours} onChange={(e) => setForm((f) => ({ ...f, workingHours: e.target.value }))} placeholder="09:00–18:00, B.e.–Şənbə" className="sm:col-span-2" />
            </div>
            <Textarea
              label="Haqqımızda"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Salon haqqında qısa məlumat..."
            />
            {profileError && <Alert variant="error">{profileError}</Alert>}
            {profileStatus === AsyncStatus.SUCCESS && <Alert variant="success">Profil yeniləndi!</Alert>}
            <Button type="submit" isLoading={profileStatus === AsyncStatus.LOADING}>
              {t('action.save')}
            </Button>
          </form>
        </CardBody>
      </Card>

      {/* Change password */}
      <Card>
        <CardBody>
          <h2 className="mb-4 font-semibold text-gray-900">{t('auth.confirm.password')}</h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <Input label="Cari şifrə"    type="password" value={pw.current}  onChange={(e) => setPw((p) => ({ ...p, current:  e.target.value }))} required />
            <Input label={t('auth.password')} type="password" value={pw.next}    onChange={(e) => setPw((p) => ({ ...p, next:     e.target.value }))} required />
            <Input label={t('auth.confirm.password')} type="password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm:  e.target.value }))} required />
            {pwError && <Alert variant="error">{pwError}</Alert>}
            {pwStatus === AsyncStatus.SUCCESS && <Alert variant="success">Şifrə dəyişdirildi!</Alert>}
            <Button type="submit" variant="secondary" isLoading={pwStatus === AsyncStatus.LOADING}>
              Şifrəni dəyiş
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
