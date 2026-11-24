import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const replace = vi.fn();
const router = { replace };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

let user: { role: string } | null = null;
vi.mock('@/shared/contexts/AuthContext', () => ({ useAuth: () => ({ user, isLoading: false }) }));
vi.mock('@/design-system', () => ({ AccountFormSkeleton: () => <div data-testid="account-skeleton" /> }));
vi.mock('@/modules/account/views/BuyerAccountView', () => ({ BuyerAccountView: () => <div data-testid="buyer-account" /> }));

import { AccountView } from './AccountView';

describe('AccountView routing by role', () => {
  beforeEach(() => replace.mockReset());

  it('dealer → their dashboard', () => {
    user = { role: 'DEALER' };
    render(<AccountView />);
    expect(replace).toHaveBeenCalledWith('/dashboard/account');
    expect(screen.queryByTestId('buyer-account')).toBeNull();
    // the target page's skeleton while the redirect lands — was a blank page until 2026-11-23
    expect(screen.getByTestId('account-skeleton')).toBeTruthy();
  });

  it('admin stays on the account page — no bounce to the DEALER-only dashboard (loop)', () => {
    user = { role: 'ADMIN' };
    render(<AccountView />);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByTestId('buyer-account')).toBeTruthy();
  });

  it('buyer sees the account page', () => {
    user = { role: 'BUYER' };
    render(<AccountView />);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByTestId('buyer-account')).toBeTruthy();
  });
});
