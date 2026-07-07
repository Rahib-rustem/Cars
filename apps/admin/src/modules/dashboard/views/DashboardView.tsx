import { useGetStatsQuery } from '@/services/endpoints/statistics/statisticsApi';
import { Card, CardBody, PageLoader, Alert } from '@cars/ui/components';
import { ListIcon, ClockIcon, BarChartIcon, BuildingIcon } from '@cars/ui/icons';
import { KpiCard } from '@/shared/components/KpiCard';
import { t } from '@/shared/utils/t';
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

export function DashboardView() {
  const { data: stats, isLoading, isError } = useGetStatsQuery();

  if (isLoading) return <PageLoader text={t('admin.loading')} />;
  if (isError || !stats) return <Alert variant="error">{t('common.noData')}</Alert>;

  const fuelChartData = Object.entries(stats.fuelTypeDistribution).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('admin.dash.title')}</h1>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={t('admin.dash.total')}   value={stats.totalListings}     icon={<ListIcon size={18} />} />
        <KpiCard label={t('admin.dash.pending')}  value={stats.pendingModeration}  icon={<ClockIcon size={18} />} />
        <KpiCard label={t('admin.dash.active')}   value={stats.activeListings}     icon={<BarChartIcon size={18} />} />
        <KpiCard
          label={t('admin.dash.dealers')}
          value={stats.totalDealers}
          sub={t('admin.dash.verified', { count: String(stats.verifiedDealers) })}
          icon={<BuildingIcon size={18} />}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardBody>
            <h2 className="mb-4 font-semibold text-gray-900">{t('admin.dash.monthly')}</h2>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={stats.monthlyListings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#1D6FEB" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="mb-4 font-semibold text-gray-900">{t('admin.dash.fuel')}</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={fuelChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#1D6FEB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
