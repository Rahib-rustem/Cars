import { apiClient } from '@/shared/libs/api';
import type { Car, Page, Role } from '@cars/types';

export interface AccountSummary {
  userId: number;
  phone: string;
  email: string | null;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
  role: Role;
  activeListings: number;
  pendingListings: number;
  totalListings: number;
  canDeleteAccount: boolean;
}

function hideSyntheticEmail(summary: AccountSummary): AccountSummary {
  return summary.email?.endsWith('@otp.placeholder')
    ? { ...summary, email: null }
    : summary;
}

export interface TelegramStatus {
  enabled: boolean;
  linked: boolean;
  linkUrl: string;
}

export const accountApi = {
  getSummary(): Promise<AccountSummary> {
    return apiClient.get<AccountSummary>('/account/summary').then((r) => hideSyntheticEmail(r.data));
  },

  getTelegramStatus(): Promise<TelegramStatus> {
    return apiClient.get<TelegramStatus>('/account/telegram/status').then((r) => r.data);
  },

  updateProfile(data: {
    firstName?: string;
    lastName?: string;
    email?: string;
  }): Promise<AccountSummary> {
    return apiClient.put<AccountSummary>('/account/profile', data).then((r) => hideSyntheticEmail(r.data));
  },

  sendEmailVerificationCode(): Promise<void> {
    return apiClient.post('/account/email/verify/send').then(() => undefined);
  },

  confirmEmailVerificationCode(code: string): Promise<AccountSummary> {
    return apiClient
      .post<AccountSummary>('/account/email/verify/confirm', { code })
      .then((r) => hideSyntheticEmail(r.data));
  },

  getListings(params: Record<string, string | number> = {}): Promise<Page<Car>> {
    return apiClient.get<Page<Car>>('/account/listings', { params }).then((r) => r.data);
  },

  deleteAccount(): Promise<void> {
    return apiClient.delete('/account').then(() => undefined);
  },
};
