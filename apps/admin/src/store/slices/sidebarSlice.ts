import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface SidebarState {
  pendingModeration: number;
  unseenBusinessApplications: number;
  /** Unseen pending salon profile reviews (Avtosalonlar və İdxalçılar). */
  unseenSalonReviews: number;
}

const sidebarSlice = createSlice({
  name: 'sidebar',
  initialState: {
    pendingModeration: 0,
    unseenBusinessApplications: 0,
    unseenSalonReviews: 0,
  } as SidebarState,
  reducers: {
    setPendingModeration(state, action: PayloadAction<number>) {
      state.pendingModeration = action.payload;
    },
    incrementPendingModeration(state) {
      state.pendingModeration += 1;
    },
    decrementPendingModeration(state) {
      state.pendingModeration = Math.max(0, state.pendingModeration - 1);
    },
    setUnseenBusinessApplications(state, action: PayloadAction<number>) {
      state.unseenBusinessApplications = action.payload;
    },
    setUnseenSalonReviews(state, action: PayloadAction<number>) {
      state.unseenSalonReviews = action.payload;
    },
  },
});

export const {
  setPendingModeration,
  incrementPendingModeration,
  decrementPendingModeration,
  setUnseenBusinessApplications,
  setUnseenSalonReviews,
} = sidebarSlice.actions;

export default sidebarSlice.reducer;

interface SidebarSliceState { sidebar: SidebarState }
export const selectPendingModeration = (s: SidebarSliceState) => s.sidebar.pendingModeration;
export const selectUnseenBusinessApplications = (s: SidebarSliceState) =>
  s.sidebar.unseenBusinessApplications;
export const selectUnseenSalonReviews = (s: SidebarSliceState) => s.sidebar.unseenSalonReviews;
