import { useGetStatsQuery } from '@/services/endpoints/statistics/statisticsApi';
import { Card, CardBody, PageLoader, Alert } from '@cars/ui/components';
import { t } from '@/shared/utils/t';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const FUEL_COLORS = ['#1D6FEB', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export function StatisticsView() {
  const { data: stats, isLoading, isError } = useGetStatsQuery();

  if (isLoading) return <PageLoader text={t('admin.loading')} />;
  if (isError || !stats) return <Alert variant="error">{t('common.noData')}</Alert>;

  const fuelData = Object.entries(stats.fuelTypeDistribution).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{t('admin.stats.title')}</h1>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardBody>
            <h2 className="mb-4 font-semibold text-gray-900">{t('admin.stats.monthly.listings')}</h2>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={stats.monthlyListings}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="count"
                  stroke="#1D6FEB"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  name={t('dealer.listings')}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="mb-4 font-semibold text-gray-900">{t('admin.stats.monthly.dealers')}</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={stats.monthlyDealers}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#22c55e" radius={[4, 4, 0, 0]} name={t('dealer.title')} />
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h2 className="mb-4 font-semibold text-gray-900">{t('admin.stats.fuel')}</h2>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={fuelData}
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }: { name: string; percent: number }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                >
                  {fuelData.map((_, i) => (
                    <Cell key={i} fill={FUEL_COLORS[i % FUEL_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
