import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithUnauthorizedRedirect } from '@/services/interceptors/withUnauthorizedRedirect';

export const baseApi = createApi({
  reducerPath: 'adminApi',
  baseQuery: baseQueryWithUnauthorizedRedirect,
  tagTypes: [
    'Cars',
    'ModerationQueue',
    'Dealers',
    'Users',
    'Statistics',
    'Auth',
    'Notifications',
    'Roles',
    'Permissions',
    'VerificationRequests',
    'SalonReviews',
    'ImporterApplications',
    'ListingReports',
    'AdminStaff',
    'ContentPages',
    'ContentRevisions',
    'PlatformSettings',
    'AiDashboard',
    'AiBilling',
    'AiSettings',
    'AiUsage',
    'AiEvents',
    'VehicleCatalog',
  ],
  endpoints: () => ({}),
});
