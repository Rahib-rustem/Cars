import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse } from '@cars/types';
import { TOKEN_KEY } from '@/services/interceptors/prepareAdminHeaders';

export interface AdminUser {
  userId:       number;
  email:        string;
  firstName:    string;
  lastName:     string;
  isSuperAdmin: boolean;
  permissions:  string[];
}

interface AuthState {
  /** True once HttpOnly session is confirmed via /auth/me or login */
  sessionAuthenticated: boolean;
  user:      AdminUser | null;
  isLoading: boolean;
}

function toAdminUser(data: AuthResponse): AdminUser {
  return {
    userId:       data.userId,
    email:        data.email,
    firstName:    data.firstName,
    lastName:     data.lastName,
    isSuperAdmin: data.isSuperAdmin ?? false,
    permissions:  data.permissions ?? [],
  };
}

const initialState: AuthState = {
  sessionAuthenticated: false,
  user:      null,
  isLoading: true,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<AuthResponse>) {
      state.sessionAuthenticated = true;
      state.user  = toAdminUser(action.payload);
      state.isLoading = false;
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch { /* noop */ }
    },
    setUserFromMe(state, action: PayloadAction<AuthResponse>) {
      state.sessionAuthenticated = true;
      state.user = toAdminUser(action.payload);
      state.isLoading = false;
    },
    setAuthLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
    clearCredentials(state) {
      state.sessionAuthenticated = false;
      state.user  = null;
      state.isLoading = false;
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch { /* noop */ }
    },
  },
});

export const { setCredentials, setUserFromMe, setAuthLoading, clearCredentials } = authSlice.actions;
export default authSlice.reducer;

// ── Selectors ──────────────────────────────────────────────────
interface AuthSliceState { auth: AuthState }
/** @deprecated No client-readable JWT; always null. */
export const selectAuthToken       = (_s: AuthSliceState) => null as string | null;
export const selectAuthUser        = (s: AuthSliceState) => s.auth.user;
export const selectAuthLoading     = (s: AuthSliceState) => s.auth.isLoading;
export const selectIsAuthenticated = (s: AuthSliceState) =>
  s.auth.sessionAuthenticated && !!s.auth.user;
export const selectIsSuperAdmin    = (s: AuthSliceState) => s.auth.user?.isSuperAdmin ?? false;
const EMPTY_PERMISSIONS: string[] = [];
export const selectPermissions     = (s: AuthSliceState) => s.auth.user?.permissions ?? EMPTY_PERMISSIONS;
