import type { Page } from '@playwright/test';

/**
 * Authenticates a fresh buyer via the real OTP flow, purely over the API (no UI), so listing
 * tests can start already logged in. Relies on the backend running with
 * app.otp.expose-code-in-response=true (OTP_EXPOSE_CODE=true) — dev-only, never set in prod —
 * which echoes the OTP digits back in the /otp/send response instead of sending a real SMS.
 * Uses page.request so the session cookies land in the same browser context as `page`.
 */
async function csrfHeaders(page: Page): Promise<Record<string, string>> {
  const res = await page.request.get('/api/auth/csrf');
  const { headerName, token } = await res.json();
  return { [headerName]: token };
}

export async function authenticateBuyer(page: Page): Promise<{ phone: string; userId: number }> {
  const phone = `+99450${Math.floor(1000000 + Math.random() * 8999999)}`;

  // Fetch a fresh CSRF token right before each mutating call — Spring Security's
  // BREACH-protection XOR-masks a new token representation on every /csrf response, and a
  // token captured earlier (especially across a session change, e.g. otp/verify) can fail.
  const sendRes = await page.request.post('/api/auth/otp/send', {
    headers: await csrfHeaders(page),
    data: { phone },
  });
  if (!sendRes.ok()) {
    throw new Error(`OTP send failed (${sendRes.status()}): ${await sendRes.text()}`);
  }
  const { code } = await sendRes.json();
  if (!code) {
    throw new Error(
      'OTP send did not echo a code — backend must run with OTP_EXPOSE_CODE=true for e2e tests.',
    );
  }

  const verifyRes = await page.request.post('/api/auth/otp/verify', {
    headers: await csrfHeaders(page),
    data: { phone, code },
  });
  if (!verifyRes.ok()) {
    throw new Error(`OTP verify failed (${verifyRes.status()}): ${await verifyRes.text()}`);
  }
  const auth = await verifyRes.json();

  // The HttpOnly session cookies now exist, but AuthContext (client-side) only trusts a
  // session after either a real UI login call or a cached `auth_user` localStorage entry —
  // otherwise AuthGuard bounces every /dashboard or /account page back to /login. Seed that
  // cache so pages load already-authenticated, matching what a real OTP login leaves behind.
  await page.addInitScript(
    ({ key, user }) => {
      window.localStorage.setItem(key, JSON.stringify(user));
    },
    {
      key: 'auth_user',
      user: {
        id: auth.userId,
        email: auth.email,
        firstName: auth.firstName,
        lastName: auth.lastName,
        phone: auth.phone ?? null,
        role: auth.role,
        dealerId: auth.dealerId ?? null,
      },
    },
  );

  return { phone, userId: auth.userId };
}
