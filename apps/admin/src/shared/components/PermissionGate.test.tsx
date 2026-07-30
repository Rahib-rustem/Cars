import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import { PermissionGate } from './PermissionGate';
import authReducer, { type AdminUser } from '@/store/slices/authSlice';

function renderWithAuth(user: AdminUser | null, ui: React.ReactElement) {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: { sessionAuthenticated: !!user, user, isLoading: false },
    },
  });
  return render(<Provider store={store}>{ui}</Provider>);
}

function user(overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    userId: 1,
    email: 'admin@example.com',
    firstName: 'A',
    lastName: 'B',
    isSuperAdmin: false,
    permissions: [],
    ...overrides,
  };
}

describe('PermissionGate', () => {
  it('super admin always sees the content, regardless of listed permissions', () => {
    renderWithAuth(
      user({ isSuperAdmin: true, permissions: [] }),
      <PermissionGate permission="vehicle_catalog.delete">
        <div>secret</div>
      </PermissionGate>,
    );
    expect(screen.getByText('secret')).toBeInTheDocument();
  });

  it('non-admin without the permission sees the fallback, not the content', () => {
    renderWithAuth(
      user({ permissions: ['cars.read'] }),
      <PermissionGate permission="vehicle_catalog.delete" fallback={<div>blocked</div>}>
        <div>secret</div>
      </PermissionGate>,
    );
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
    expect(screen.getByText('blocked')).toBeInTheDocument();
  });

  it('non-admin with the exact permission sees the content', () => {
    renderWithAuth(
      user({ permissions: ['vehicle_catalog.delete'] }),
      <PermissionGate permission="vehicle_catalog.delete">
        <div>secret</div>
      </PermissionGate>,
    );
    expect(screen.getByText('secret')).toBeInTheDocument();
  });

  it('array form: any matching permission is enough', () => {
    renderWithAuth(
      user({ permissions: ['vehicle_catalog.read'] }),
      <PermissionGate permission={['vehicle_catalog.delete', 'vehicle_catalog.read']}>
        <div>secret</div>
      </PermissionGate>,
    );
    expect(screen.getByText('secret')).toBeInTheDocument();
  });

  it('no user (logged out) never sees permission-gated content', () => {
    renderWithAuth(
      null,
      <PermissionGate permission="vehicle_catalog.read" fallback={<div>blocked</div>}>
        <div>secret</div>
      </PermissionGate>,
    );
    expect(screen.queryByText('secret')).not.toBeInTheDocument();
    expect(screen.getByText('blocked')).toBeInTheDocument();
  });

  it('no fallback provided renders nothing when denied', () => {
    const { container } = renderWithAuth(
      user({ permissions: [] }),
      <PermissionGate permission="vehicle_catalog.read">
        <div>secret</div>
      </PermissionGate>,
    );
    expect(container.textContent).toBe('');
  });
});
