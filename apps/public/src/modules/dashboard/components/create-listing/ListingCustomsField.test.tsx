import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ListingCustomsField } from './ListingCustomsField';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

function renderField(props: Partial<Parameters<typeof ListingCustomsField>[0]> = {}) {
  const onChange = vi.fn();
  render(
    <I18nProvider initialDictionary={az}>
      <ListingCustomsField
        availableByOrder
        value={null}
        onChange={onChange}
        {...props}
      />
    </I18nProvider>,
  );
  return { onChange };
}

describe('ListingCustomsField', () => {
  it('stays hidden until the listing is marked Sifarişlə', () => {
    renderField({ availableByOrder: false });
    expect(screen.queryByText('Gömrük rüsumu')).not.toBeInTheDocument();
  });

  it('lets the seller say whether customs is in the price', async () => {
    const user = userEvent.setup();
    const { onChange } = renderField();

    expect(screen.getByText('Gömrük rüsumu')).toBeInTheDocument();
    await user.click(screen.getByLabelText('Qiymətə daxildir'));
    expect(onChange).toHaveBeenCalledWith(true);

    await user.click(screen.getByLabelText('Qiymətə daxil deyil'));
    expect(onChange).toHaveBeenCalledWith(false);
  });
});
