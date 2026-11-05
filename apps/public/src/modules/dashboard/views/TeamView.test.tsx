import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import type { DealerTeam } from '@cars/types';
import { ConfirmProvider, ToastProvider } from '@cars/ui/overlays';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { TeamView } from './TeamView';

const mockUser = { current: { id: 1 } };
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('@/shared/contexts/AuthContext', () => ({ useAuth: () => ({ user: mockUser.current }) }));

const api = vi.hoisted(() => ({
  getTeam: vi.fn(),
  inviteToTeam: vi.fn(),
  resendTeamInvitation: vi.fn(),
  cancelTeamInvitation: vi.fn(),
  changeTeamRole: vi.fn(),
  removeTeamMember: vi.fn(),
}));
vi.mock('../services/dashboardApi', () => ({ dashboardApi: api }));

function team(myRole: DealerTeam['myRole']): DealerTeam {
  return {
    myRole,
    maxMembers: 10,
    members: [
      { userId: 1, name: 'Sahib Bəy', phone: '+994501111111', role: 'OWNER', joinedAt: '2026-01-01T10:00:00' },
      { userId: 2, name: 'Menecer', phone: '+994502222222', role: 'MANAGER', joinedAt: '2026-11-01T10:00:00' },
      { userId: 3, name: 'Satıcı', phone: '+994503333333', role: 'STAFF', joinedAt: '2026-11-02T10:00:00' },
    ],
    invitations: [{ id: 9, phone: '+994504444444', role: 'STAFF', smsSent: false, expiresAt: '2026-11-12T10:00:00', createdAt: '2026-11-05T10:00:00' }],
  };
}

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ToastProvider>
        <ConfirmProvider>
          <TeamView />
        </ConfirmProvider>
      </ToastProvider>
    </I18nProvider>,
  );
}

describe('TeamView', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset());
    api.inviteToTeam.mockResolvedValue({});
    api.removeTeamMember.mockResolvedValue(undefined);
    api.changeTeamRole.mockResolvedValue(undefined);
  });

  it('owner: sees everyone, can invite a manager, change roles, remove; a failed SMS is visible', async () => {
    mockUser.current = { id: 1 };
    api.getTeam.mockResolvedValue(team('OWNER'));
    const user = userEvent.setup();
    renderView();

    expect(await screen.findByTestId('team-count')).toHaveTextContent('3 / 10');
    expect(screen.getByTestId('invitation-9')).toHaveTextContent(az['dash.team.smsFailed']);
    await user.selectOptions(screen.getByLabelText(`${az['dash.team.role']}: Satıcı`), 'MANAGER');
    expect(api.changeTeamRole).toHaveBeenCalledWith(3, 'MANAGER');

    await user.type(screen.getByLabelText(az['dash.team.phone']), '0505555555');
    await user.click(screen.getByRole('radio', { name: new RegExp(az['dash.team.role.MANAGER']) }));
    await user.click(screen.getByRole('button', { name: az['dash.team.send'] }));
    expect(api.inviteToTeam).toHaveBeenCalledWith({ phone: '0505555555', role: 'MANAGER' });
  });

  it('manager: may invite STAFF only, remove STAFF but not a manager, no role changes', async () => {
    mockUser.current = { id: 2 };
    api.getTeam.mockResolvedValue(team('MANAGER'));
    renderView();

    const form = await screen.findByTestId('invite-form');
    expect(within(form).queryByLabelText(new RegExp(az['dash.team.role.MANAGER']))).toBeNull();
    expect(within(screen.getByTestId('member-3')).getByRole('button', { name: az['dash.team.remove'] })).toBeInTheDocument();
    expect(screen.queryByLabelText(`${az['dash.team.role']}: Satıcı`)).toBeNull();
    expect(within(screen.getByTestId('member-2')).getByRole('button', { name: az['dash.team.leave'] })).toBeInTheDocument();
  });

  it('staff: no invite form, no remove buttons', async () => {
    mockUser.current = { id: 3 };
    api.getTeam.mockResolvedValue({ ...team('STAFF'), invitations: [] });
    renderView();

    await screen.findByTestId('member-1');
    expect(screen.queryByTestId('invite-form')).toBeNull();
    expect(screen.queryByRole('button', { name: az['dash.team.remove'] })).toBeNull();
  });

  it('removing asks first and names the person', async () => {
    mockUser.current = { id: 1 };
    api.getTeam.mockResolvedValue(team('OWNER'));
    const user = userEvent.setup();
    renderView();

    await user.click(within(await screen.findByTestId('member-3')).getByRole('button', { name: az['dash.team.remove'] }));
    expect(await screen.findByText(/Satıcı komandadan çıxarılsın/)).toBeInTheDocument();
    expect(api.removeTeamMember).not.toHaveBeenCalled();
  });
});
