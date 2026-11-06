import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { DealerAccountView } from './DealerAccountView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/dashboard/account',
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const patchUser = vi.fn();
let mockUser: { firstName: string; lastName: string; email: string | null; phone: string } | null = {
  firstName: 'Rəşad',
  lastName: 'Məmmədov',
  email: 'rashad@example.com',
  phone: '+994551233456',
};
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    patchUser: (...args: unknown[]) => patchUser(...args),
  }),
}));

const updateProfile = vi.fn();
vi.mock('../services/accountApi', () => ({
  accountApi: {
    updateProfile: (...args: unknown[]) => updateProfile(...args),
  },
}));

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <DealerAccountView />
    </I18nProvider>,
  );
}

describe('DealerAccountView — profile (name + email)', () => {
  beforeEach(() => {
    patchUser.mockReset();
    updateProfile.mockReset();
    mockUser = {
      firstName: 'Rəşad',
      lastName: 'Məmmədov',
      email: 'rashad@example.com',
      phone: '+994551233456',
    };
  });

  it('prefills first/last name and email from the account, and shows the phone read-only in the banner', () => {
    renderView();

    expect(screen.getByLabelText(az['auth.name.first'])).toHaveValue('Rəşad');
    expect(screen.getByLabelText(az['auth.name.last'])).toHaveValue('Məmmədov');
    expect(screen.getByLabelText(az['account.email.optional'])).toHaveValue('rashad@example.com');
    expect(screen.getByText('+994551233456')).toBeInTheDocument();
  });

  it('disables save until something actually changed', async () => {
    const user = userEvent.setup();
    renderView();

    const saveButton = screen.getByRole('button', { name: az['account.profile.saveChanges'] });
    expect(saveButton).toBeDisabled();

    await user.type(screen.getByLabelText(az['auth.name.first']), 'x');
    expect(saveButton).toBeEnabled();
  });

  it('blocks submit with an empty first name', async () => {
    const user = userEvent.setup();
    renderView();

    const firstNameInput = screen.getByLabelText(az['auth.name.first']);
    await user.clear(firstNameInput);
    // A no-op edit to a different field re-enables Save so the click below reaches validation.
    await user.type(screen.getByLabelText(az['auth.name.last']), 'v');
    await user.click(screen.getByRole('button', { name: az['account.profile.saveChanges'] }));

    expect(await screen.findByText(az['common.fieldRequired'])).toBeInTheDocument();
    expect(updateProfile).not.toHaveBeenCalled();
  });

  it('saves only the changed fields and patches the auth user on success', async () => {
    const user = userEvent.setup();
    updateProfile.mockResolvedValue({
      userId: 1,
      firstName: 'Elvin',
      lastName: 'Məmmədov',
      email: 'rashad@example.com',
      emailVerified: false,
      phone: '+994551233456',
      role: 'DEALER',
      activeListings: 0,
      pendingListings: 0,
      totalListings: 0,
      canDeleteAccount: true,
    });
    renderView();

    const firstNameInput = screen.getByLabelText(az['auth.name.first']);
    await user.clear(firstNameInput);
    await user.type(firstNameInput, 'Elvin');
    await user.click(screen.getByRole('button', { name: az['account.profile.saveChanges'] }));

    expect(await screen.findByText(az['account.profileSaved'])).toBeInTheDocument();
    // Only the field that actually changed is sent — not the unchanged lastName/email too.
    expect(updateProfile).toHaveBeenCalledWith({ firstName: 'Elvin' });
    expect(patchUser).toHaveBeenCalledWith(
      expect.objectContaining({ firstName: 'Elvin', lastName: 'Məmmədov', email: 'rashad@example.com' }),
    );
  });

  it('has no password section — sign-in is phone + OTP only', () => {
    const { container } = renderView();
    expect(container.querySelector('input[type="password"]')).toBeNull();
    expect(screen.queryByText('Şifrəni dəyiş')).toBeNull();
  });
});
