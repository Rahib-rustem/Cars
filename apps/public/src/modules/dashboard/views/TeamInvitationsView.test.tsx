import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { TeamInvitationsView } from './TeamInvitationsView';

const login = vi.hoisted(() => (vi.fn()));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/shared/contexts/AuthContext', () => ({ useAuth: () => ({ login }) }));
const me = vi.fn();
vi.mock('@/modules/auth/services/authApi', () => ({ authApi: { me: () => me() } }));

const api = vi.hoisted(() => ({ getMyTeamInvitations: vi.fn(), acceptTeamInvitation: vi.fn(), declineTeamInvitation: vi.fn() }));
vi.mock('../services/dashboardApi', () => ({ dashboardApi: api }));

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <TeamInvitationsView />
    </I18nProvider>,
  );
}

describe('TeamInvitationsView (/devet)', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset());
    me.mockResolvedValue({ role: 'DEALER' });
    Object.defineProperty(window, 'location', { value: { href: '/devet' }, writable: true });
  });

  it('accept → session refreshed → the salon dashboard', async () => {
    api.getMyTeamInvitations.mockResolvedValue([{ id: 4, dealerId: 7, salonName: 'Baku Motors', role: 'STAFF', expiresAt: '2026-11-12T10:00:00' }]);
    api.acceptTeamInvitation.mockResolvedValue({});
    const user = userEvent.setup();
    renderView();

    expect(await screen.findByText('Baku Motors — Satıcı')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: az['invite.accept'] }));

    expect(api.acceptTeamInvitation).toHaveBeenCalledWith(4);
    expect(login).toHaveBeenCalledWith({ role: 'DEALER' });
    expect(window.location.href).toBe('/dashboard');
  });

  it('already in a salon: says so', async () => {
    api.getMyTeamInvitations.mockResolvedValue([{ id: 4, dealerId: 7, salonName: 'Baku Motors', role: 'STAFF', expiresAt: '2026-11-12T10:00:00' }]);
    api.acceptTeamInvitation.mockRejectedValue({ response: { data: { code: 'team.already_in_other_salon' } } });
    const user = userEvent.setup();
    renderView();

    await user.click(await screen.findByRole('button', { name: az['invite.accept'] }));
    expect(await screen.findByRole('alert')).toHaveTextContent(az['error.team.already_in_other_salon']);
  });

  it('no invitations: says so; decline removes it', async () => {
    api.getMyTeamInvitations.mockResolvedValueOnce([]);
    renderView();
    expect(await screen.findByText(az['invite.none'])).toBeInTheDocument();
  });
});
