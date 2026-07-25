import { useEffect, useRef, type ReactNode } from 'react';
import { PageLoader } from '@cars/ui/components';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  clearCredentials,
  setAuthLoading,
  setUserFromMe,
  selectAuthLoading,
} from '@/store/slices/authSlice';
import { useLazyGetMeQuery, useLazyEnsureCsrfQuery } from '@/services/endpoints/auth/authApi';
import { TOKEN_KEY } from '@/services/interceptors/prepareAdminHeaders';
import { t } from '@/shared/utils/t';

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

  if (isLoading) {
    return <PageLoader text={t('admin.loading')} className="h-screen" />;
  }

  return children;
}
