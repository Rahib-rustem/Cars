import { configureStore } from '@reduxjs/toolkit';
import { baseApi } from '@/services/baseApi';
import authReducer from './slices/authSlice';
import notificationsReducer from './slices/notificationsSlice';
import sidebarReducer from './slices/sidebarSlice';

// Register RTK Query endpoint slices
import '@/services/endpoints/auth/authApi';
import '@/services/endpoints/cars/carsApi';
import '@/services/endpoints/cities/citiesApi';
import '@/services/endpoints/dealers/dealersApi';
import '@/services/endpoints/users/usersApi';
import '@/services/endpoints/statistics/statisticsApi';
import '@/services/endpoints/roles/rolesApi';
import '@/services/endpoints/admin-staff/adminStaffApi';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    notifications: notificationsReducer,
    sidebar: sidebarReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(baseApi.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
