import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { resetCitiesCache } from '@/shared/hooks/useLoadCities';
import { CityGridPicker } from './CityGridPicker';

// 2026-11-26, e2e B1: GET /api/cities was aborted once and the create form showed «Şəhərləri
// götürmək mümkün olmadı» with no way out but closing the picker, and nothing logged the cause.
const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/shared/libs/api', () => ({ apiClient: api }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/',
}));

const CITIES = [
  { id: 1, name: 'Bakı' },
  { id: 2, name: 'Gəncə' },
  { id: 3, name: 'Sumqayıt' },
];

const wrap = (ui: React.ReactElement) => render(<I18nProvider initialDictionary={az}>{ui}</I18nProvider>);

describe('CityGridPicker load failure', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetCitiesCache();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('logs the cause, offers a retry, and the retry lets the seller pick the city', async () => {
    const aborted = new Error('Request aborted');
    api.get.mockRejectedValueOnce(aborted).mockResolvedValueOnce({ data: CITIES });
    const onChange = vi.fn();
    wrap(<CityGridPicker value="" onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: az['admin.dealers.selectCity'] }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(az['admin.cars.citiesLoadError']);
    expect(console.error).toHaveBeenCalledWith('[city-picker] loading cities failed', aborted);

    fireEvent.click(screen.getByRole('button', { name: az['action.retry'] }));

    // Bakı is both a popular chip and a grid card — either picks it
    fireEvent.click((await screen.findAllByRole('button', { name: 'Bakı' }))[0]);
    expect(onChange).toHaveBeenCalledWith('Bakı');
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it('a loaded list shows no error and no retry', async () => {
    api.get.mockResolvedValueOnce({ data: CITIES });
    wrap(<CityGridPicker value="Gəncə" onChange={() => {}} />);

    fireEvent.click(screen.getByRole('button', { name: 'Gəncə' }));

    expect(await screen.findAllByRole('button', { name: 'Sumqayıt' })).not.toHaveLength(0);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: az['action.retry'] })).not.toBeInTheDocument();
    expect(console.error).not.toHaveBeenCalled();
  });
});
