import { create } from 'zustand';

import type { Shift } from '@/types/common';

interface AppStore {
  currentShift: Shift;
  setCurrentShift: (shift: Shift) => void;
  // Prepared for future stages: stock alerts and sales cart.
}

const SHIFT_STORAGE_KEY = 'lubricentro_mp_shift';

const getInitialShift = (): Shift => {
  try {
    const storedShift = sessionStorage.getItem(SHIFT_STORAGE_KEY);
    if (storedShift === 'MORNING' || storedShift === 'AFTERNOON') {
      return storedShift;
    }
  } catch {
    // Ignore storage access errors in restricted environments.
  }

  const currentHour = new Date().getHours();
  return currentHour < 14 ? 'MORNING' : 'AFTERNOON';
};

export const useAppStore = create<AppStore>((set) => ({
  currentShift: getInitialShift(),
  setCurrentShift: (shift) => {
    try {
      sessionStorage.setItem(SHIFT_STORAGE_KEY, shift);
    } catch {
      // Ignore storage access errors in restricted environments.
    }
    set({ currentShift: shift });
  },
}));
