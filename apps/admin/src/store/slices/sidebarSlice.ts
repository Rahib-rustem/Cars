import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface SidebarState {
  pendingModeration: number;
  unseenBusinessApplications: number;
  /** Unseen pending salon profile reviews (Avtosalonlar). */
  unseenSalonReviews: number;
  /** Approved SHOWROOM dealers admin hasn't opened yet. */
  unseenShowroomDealers: number;
  /** Approved IMPORTER dealers admin hasn't opened yet. */
  unseenImporterDealers: number;
}

const sidebarSlice = createSlice({
  name: 'sidebar',
  initialState: {
    pendingModeration: 0,
    unseenBusinessApplications: 0,
    unseenSalonReviews: 0,
    unseenShowroomDealers: 0,
    unseenImporterDealers: 0,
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
    setUnseenShowroomDealers(state, action: PayloadAction<number>) {
      state.unseenShowroomDealers = action.payload;
    },
    setUnseenImporterDealers(state, action: PayloadAction<number>) {
      state.unseenImporterDealers = action.payload;
    },
  },
});

export const {
  setPendingModeration,
  incrementPendingModeration,
  decrementPendingModeration,
  setUnseenBusinessApplications,
  setUnseenSalonReviews,
  setUnseenShowroomDealers,
  setUnseenImporterDealers,
} = sidebarSlice.actions;

export default sidebarSlice.reducer;

interface SidebarSliceState { sidebar: SidebarState }
export const selectPendingModeration = (s: SidebarSliceState) => s.sidebar.pendingModeration;
export const selectUnseenBusinessApplications = (s: SidebarSliceState) =>
  s.sidebar.unseenBusinessApplications;
export const selectUnseenSalonReviews = (s: SidebarSliceState) => s.sidebar.unseenSalonReviews;
export const selectUnseenShowroomDealers = (s: SidebarSliceState) =>
  s.sidebar.unseenShowroomDealers;
export const selectUnseenImporterDealers = (s: SidebarSliceState) =>
  s.sidebar.unseenImporterDealers;
