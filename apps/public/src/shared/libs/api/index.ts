import { createApiClient } from '@cars/api-client';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8080/api';

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
}

export const apiClient = createApiClient({
  baseURL: API_URL,
  getToken: getAuthToken,
  onUnauthorized: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
  },
});
