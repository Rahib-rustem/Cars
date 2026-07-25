import { apiClient, ensureCsrf } from '@/shared/libs/api';
import type {
  AuthResponse,
  LoginRequest,
  OtpSendRequest,
  OtpSendResponse,
  OtpVerifyRequest,
} from '@cars/types';

export const authApi = {
  /** Dealer / buyer email+password login */
  async login(data: LoginRequest) {
    await ensureCsrf();
    return apiClient.post<AuthResponse>('/auth/login', data);
  },

  /** Step 1 — send OTP to phone (buyer login) */
  async sendOtp(data: OtpSendRequest) {
    await ensureCsrf();
    return apiClient.post<OtpSendResponse>('/auth/otp/send', data);
  },

  /** Step 2 — verify OTP; session cookie set by API */
  async verifyOtp(data: OtpVerifyRequest) {
    await ensureCsrf();
    return apiClient.post<AuthResponse>('/auth/otp/verify', data);
  },

  /** Current session user (refreshes HttpOnly JWT cookie). */
  me() {
    return apiClient.get<AuthResponse>('/auth/me').then((r) => r.data);
  },

  async forgotPassword(data: { email: string; clientApp?: string }) {
    await ensureCsrf();
    return apiClient.post<{ message: string; devResetUrl?: string }>('/auth/forgot-password', data);
  },

  validateResetToken(token: string) {
    return apiClient.get<{ valid: boolean; emailHint?: string }>(
      '/auth/reset-password/validate',
      { params: { token } },
    ).then((res) => res.data);
  },

  async resetPassword(data: { token: string; newPassword: string }) {
    await ensureCsrf();
    return apiClient.post<{ message: string }>('/auth/reset-password', data);
  },
};
