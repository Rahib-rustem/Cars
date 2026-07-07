import { apiClient } from '@/shared/libs/api';
import type { Car, Page, Role } from '@cars/types';

export interface AccountSummary {
  userId: number;
  phone: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  activeListings: number;
  pendingListings: number;
  totalListings: number;
}

export const accountApi = {
  getSummary(): Promise<AccountSummary> {
    return apiClient.get<AccountSummary>('/account/summary').then((r) => r.data);
  },

  getListings(params: Record<string, string | number> = {}): Promise<Page<Car>> {
    return apiClient.get<Page<Car>>('/account/listings', { params }).then((r) => r.data);
  },
};
