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
  token:     string | null;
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
  token:     localStorage.getItem(TOKEN_KEY),
  user:      null,
  isLoading: !!localStorage.getItem(TOKEN_KEY),
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action: PayloadAction<AuthResponse>) {
      state.token = action.payload.token;
      state.user  = toAdminUser(action.payload);
      state.isLoading = false;
      localStorage.setItem(TOKEN_KEY, action.payload.token);
    },
    setUserFromMe(state, action: PayloadAction<AuthResponse>) {
      state.user = toAdminUser(action.payload);
      state.isLoading = false;
    },
    setAuthLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload;
    },
    clearCredentials(state) {
      state.token = null;
      state.user  = null;
      state.isLoading = false;
      localStorage.removeItem(TOKEN_KEY);
    },
  },
});

export const { setCredentials, setUserFromMe, setAuthLoading, clearCredentials } = authSlice.actions;
export default authSlice.reducer;

// ── Selectors ──────────────────────────────────────────────────
interface AuthSliceState { auth: AuthState }
export const selectAuthToken       = (s: AuthSliceState) => s.auth.token;
export const selectAuthUser        = (s: AuthSliceState) => s.auth.user;
export const selectAuthLoading     = (s: AuthSliceState) => s.auth.isLoading;
export const selectIsAuthenticated = (s: AuthSliceState) => !!s.auth.token && !!s.auth.user;
export const selectIsSuperAdmin    = (s: AuthSliceState) => s.auth.user?.isSuperAdmin ?? false;
export const selectPermissions     = (s: AuthSliceState) => s.auth.user?.permissions ?? [];
