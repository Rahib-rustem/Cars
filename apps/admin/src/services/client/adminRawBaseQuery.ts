import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { prepareAdminHeaders } from '@/services/interceptors/prepareAdminHeaders';

/** Dev: always use Vite proxy (/api → :8080) to avoid CORS and bind cookies to admin origin */
export const API_URL = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_URL ?? '/api');

export const adminRawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  credentials: 'include',
  prepareHeaders: (headers) => prepareAdminHeaders(headers),
});
