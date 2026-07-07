import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { prepareAdminHeaders } from '@/services/interceptors/prepareAdminHeaders';

/** Dev: always use Vite proxy (/api → :8080) to avoid CORS */
const API_URL = import.meta.env.DEV
  ? '/api'
  : (import.meta.env.VITE_API_URL ?? '/api');

export const adminRawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers) => prepareAdminHeaders(headers),
});
