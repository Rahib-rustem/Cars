import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface SidebarState {
  pendingModeration: number;
}

const sidebarSlice = createSlice({
  name: 'sidebar',
  initialState: { pendingModeration: 0 } as SidebarState,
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
  },
});

export const {
  setPendingModeration,
  incrementPendingModeration,
  decrementPendingModeration,
} = sidebarSlice.actions;

export default sidebarSlice.reducer;

interface SidebarSliceState { sidebar: SidebarState }
export const selectPendingModeration = (s: SidebarSliceState) => s.sidebar.pendingModeration;
