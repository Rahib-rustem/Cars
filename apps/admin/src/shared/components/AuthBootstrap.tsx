import { useEffect, useRef, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  clearCredentials,
  setAuthLoading,
  setUserFromMe,
  selectAuthLoading,
} from '@/store/slices/authSlice';
import { useLazyGetMeQuery } from '@/services/endpoints/auth/authApi';
import { TOKEN_KEY } from '@/services/interceptors/prepareAdminHeaders';

/**
 * Bootstraps auth state from localStorage token on app load.
 * Replaces AuthContext.checkAuth — uses RTK Query + Redux slice.
 */
export function AuthBootstrap({ children }: { children: ReactNode }) {
  const dispatch   = useAppDispatch();
  const isLoading  = useAppSelector(selectAuthLoading);
  const [getMe]    = useLazyGetMeQuery();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    async function bootstrap() {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token) {
        dispatch(setAuthLoading(false));
        return;
      }

      dispatch(setAuthLoading(true));
      try {
        const data = await getMe().unwrap();
        if (data.role !== 'ADMIN') {
          dispatch(clearCredentials());
          return;
        }
        dispatch(setUserFromMe(data));
      } catch {
        dispatch(clearCredentials());
      } finally {
        dispatch(setAuthLoading(false));
      }
    }

    bootstrap();
  }, [dispatch, getMe]);

  // Prevent flash of protected content before bootstrap completes
  if (isLoading && localStorage.getItem(TOKEN_KEY)) {
    return null;
  }

  return children;
}
