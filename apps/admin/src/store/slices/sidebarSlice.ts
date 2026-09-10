import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface SidebarState {
  pendingModeration: number;
  /** Open listing reports awaiting an admin (the queue is delete-on-dismiss, so this
   *  is simply the row count — shared across all admins, like pendingModeration). */
  pendingReports: number;
  unseenBusinessApplications: number;
  /** Unseen pending salon profile reviews (Avtosalonlar). */
  unseenSalonReviews: number;
  /** Approved SHOWROOM dealers admin hasn't opened yet. */
  unseenShowroomDealers: number;
}

const sidebarSlice = createSlice({
  name: 'sidebar',
  initialState: {
    pendingModeration: 0,
    pendingReports: 0,
    unseenBusinessApplications: 0,
    unseenSalonReviews: 0,
    unseenShowroomDealers: 0,
  } as SidebarState,
  reducers: {
    setPendingModeration(state, action: PayloadAction<number>) {
      state.pendingModeration = action.payload;
    },
    setPendingReports(state, action: PayloadAction<number>) {
      state.pendingReports = action.payload;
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
    setUnseenShowroomDealers(state, action: PayloadAction<number>) {
      state.unseenShowroomDealers = action.payload;
    },
  },
});

export const {
  setPendingModeration,
  setPendingReports,
  incrementPendingModeration,
  decrementPendingModeration,
  setUnseenBusinessApplications,
  setUnseenSalonReviews,
  setUnseenShowroomDealers,
} = sidebarSlice.actions;

export default sidebarSlice.reducer;

interface SidebarSliceState { sidebar: SidebarState }
export const selectPendingModeration = (s: SidebarSliceState) => s.sidebar.pendingModeration;
export const selectPendingReports = (s: SidebarSliceState) => s.sidebar.pendingReports;
export const selectUnseenBusinessApplications = (s: SidebarSliceState) =>
  s.sidebar.unseenBusinessApplications;
export const selectUnseenSalonReviews = (s: SidebarSliceState) => s.sidebar.unseenSalonReviews;
export const selectUnseenShowroomDealers = (s: SidebarSliceState) =>
  s.sidebar.unseenShowroomDealers;
