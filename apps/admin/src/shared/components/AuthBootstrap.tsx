import { useEffect, useRef, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  clearCredentials,
  setAuthLoading,
  setUserFromMe,
  selectAuthLoading,
} from '@/store/slices/authSlice';
import { useLazyGetMeQuery, useLazyEnsureCsrfQuery } from '@/services/endpoints/auth/authApi';
import { TOKEN_KEY } from '@/services/interceptors/prepareAdminHeaders';

/**
 * Bootstraps auth from HttpOnly ACCESS_TOKEN via GET /auth/me.
 */
export function AuthBootstrap({ children }: { children: ReactNode }) {
  const dispatch   = useAppDispatch();
  const isLoading  = useAppSelector(selectAuthLoading);
  const [getMe]    = useLazyGetMeQuery();
  const [ensureCsrf] = useLazyEnsureCsrfQuery();
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    async function bootstrap() {
      // Drop legacy JWT from older builds
      try {
        localStorage.removeItem(TOKEN_KEY);
      } catch { /* noop */ }

      dispatch(setAuthLoading(true));
      try {
        await ensureCsrf().unwrap();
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

    void bootstrap();
  }, [dispatch, getMe, ensureCsrf]);

  // No skeleton here on purpose: this gate resolves after one fast network round-trip
  // (/auth/me), and until it resolves we don't yet know which module is coming next — any
  // placeholder shown here is necessarily a different shape from that module's own skeleton,
  // which is exactly the "two different skeletons flash in sequence" this replaces. A brief
  // blank frame reads cleaner than a wrong-shaped one.
  if (isLoading) {
    return null;
  }

  return children;
}
