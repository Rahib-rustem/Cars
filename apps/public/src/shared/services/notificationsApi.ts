import { apiClient } from '@/shared/libs/api';
import type { Notification, Page } from '@cars/types';

export const notificationsApi = {
  list(page = 0, size = 20): Promise<Page<Notification>> {
    return apiClient
      .get<Page<Notification>>('/notifications', { params: { page, size } })
      .then((r) => r.data);
  },

  unreadCount(): Promise<number> {
    return apiClient
      .get<{ count: number }>('/notifications/unread-count')
      .then((r) => r.data.count);
  },

  markRead(id: string): Promise<void> {
    return apiClient.patch(`/notifications/${id}/read`).then(() => undefined);
  },

  markAllRead(): Promise<void> {
    return apiClient.patch('/notifications/read-all').then(() => undefined);
  },
};
