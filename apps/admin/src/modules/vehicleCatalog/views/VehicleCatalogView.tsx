import { useState } from 'react';
import { Tabs } from '@cars/ui/components';
import { t } from '@/shared/utils/t';
import { MakesTab } from '@/modules/vehicleCatalog/components/MakesTab';
import { ModelGroupsTab } from '@/modules/vehicleCatalog/components/ModelGroupsTab';
import { ModelsTab } from '@/modules/vehicleCatalog/components/ModelsTab';
import { GenerationsTab } from '@/modules/vehicleCatalog/components/GenerationsTab';
import { ModificationsTab } from '@/modules/vehicleCatalog/components/ModificationsTab';
import { CategoriesTab } from '@/modules/vehicleCatalog/components/CategoriesTab';
import { ReferenceOptionsTab } from '@/modules/vehicleCatalog/components/ReferenceOptionsTab';

const TABS = [
  { key: 'makes', label: t('admin.vehicleCatalog.tab.makes') },
  { key: 'modelGroups', label: t('admin.vehicleCatalog.tab.modelGroups') },
  { key: 'models', label: t('admin.vehicleCatalog.tab.models') },
  { key: 'generations', label: t('admin.vehicleCatalog.tab.generations') },
  { key: 'modifications', label: t('admin.vehicleCatalog.tab.modifications') },
  { key: 'categories', label: t('admin.vehicleCatalog.tab.categories') },
  { key: 'options', label: t('admin.vehicleCatalog.tab.options') },
];

export function VehicleCatalogView() {
  const [tab, setTab] = useState('makes');

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">{t('admin.vehicleCatalog.title')}</h1>

      <Tabs tabs={TABS} active={tab} onChange={setTab} />

      {tab === 'makes' && <MakesTab />}
      {tab === 'modelGroups' && <ModelGroupsTab />}
      {tab === 'models' && <ModelsTab />}
      {tab === 'generations' && <GenerationsTab />}
      {tab === 'modifications' && <ModificationsTab />}
      {tab === 'categories' && <CategoriesTab />}
      {tab === 'options' && <ReferenceOptionsTab />}
    </div>
  );
}
