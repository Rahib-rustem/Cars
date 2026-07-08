import { apiClient } from '@/shared/libs/api';
import type {
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  OtpSendRequest,
  OtpSendResponse,
  OtpVerifyRequest,
} from '@cars/types';

export const authApi = {
  /** Dealer / buyer email+password login */
  login(data: LoginRequest) {
    return apiClient.post<AuthResponse>('/auth/login', data);
  },

  /** Dealer / buyer email+password register */
  register(data: RegisterRequest) {
    return apiClient.post<AuthResponse>('/auth/register', data);
  },

  /** Step 1 — send OTP to phone (buyer login) */
  sendOtp(data: OtpSendRequest) {
    return apiClient.post<OtpSendResponse>('/auth/otp/send', data);
  },

  /** Step 2 — verify OTP and receive JWT (buyer login) */
  verifyOtp(data: OtpVerifyRequest) {
    return apiClient.post<AuthResponse>('/auth/otp/verify', data);
  },

  /** Refresh token */
  refresh(token: string) {
    return apiClient.post<AuthResponse>('/auth/refresh', { token });
  },

  forgotPassword(data: { email: string; clientApp?: string }) {
    return apiClient.post<{ message: string; devResetUrl?: string }>('/auth/forgot-password', data);
  },

  validateResetToken(token: string) {
    return apiClient.get<{ valid: boolean; emailHint?: string }>(
      '/auth/reset-password/validate',
      { params: { token } },
    ).then((res) => res.data);
  },

  resetPassword(data: { token: string; newPassword: string }) {
    return apiClient.post<{ message: string }>('/auth/reset-password', data);
  },
};
