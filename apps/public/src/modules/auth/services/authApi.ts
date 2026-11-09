import { apiClient, ensureCsrf } from '@/shared/libs/api';
import type {
  AuthResponse,
  OtpSendRequest,
  OtpSendResponse,
  OtpVerifyRequest,
} from '@cars/types';

export const authApi = {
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
};
