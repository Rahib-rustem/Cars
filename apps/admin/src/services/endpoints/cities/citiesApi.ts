import { baseApi } from '@/services/baseApi';
import type { City } from '@cars/types';

export const citiesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCities: builder.query<City[], string | void>({
      query: (search) => ({
        url: '/cities',
        params: search ? { search } : {},
      }),
    }),
  }),
});

export const { useGetCitiesQuery, useLazyGetCitiesQuery } = citiesApi;
