import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Notification } from '@cars/types';

interface NotificationsState {
  items: Notification[];
  unreadCount: number;
}

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: { items: [], unreadCount: 0 } as NotificationsState,
  reducers: {
    addNotification(state, action: PayloadAction<Notification>) {
      state.items.unshift(action.payload);
      if (!action.payload.read) state.unreadCount++;
    },
    setNotifications(state, action: PayloadAction<Notification[]>) {
      state.items = action.payload;
      state.unreadCount = action.payload.filter((n) => !n.read).length;
    },
    setUnreadCount(state, action: PayloadAction<number>) {
      state.unreadCount = action.payload;
    },
    markRead(state, action: PayloadAction<string>) {
      const n = state.items.find((x) => x.id === action.payload);
      if (n && !n.read) {
        n.read = true;
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
    },
    markAllRead(state) {
      state.items.forEach((n) => { n.read = true; });
      state.unreadCount = 0;
    },
    removeNotification(state, action: PayloadAction<string>) {
      const removed = state.items.find((x) => x.id === action.payload);
      if (removed && !removed.read) {
        state.unreadCount = Math.max(0, state.unreadCount - 1);
      }
      state.items = state.items.filter((x) => x.id !== action.payload);
    },
  },
});

export const {
  addNotification,
  setNotifications,
  setUnreadCount,
  markRead,
  markAllRead,
  removeNotification,
} = notificationsSlice.actions;
export default notificationsSlice.reducer;
