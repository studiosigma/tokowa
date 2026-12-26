import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  email?: string;
  phone?: string;
  is_setup_complete: boolean;
  isAdmin: boolean;
  store_id?: string;
}

interface AuthState {
  user: User | null;
  originalAdminUser: User | null;
  login: (user: User) => void;
  logout: () => void;
  impersonate: (sellerUser: User) => void;
  stopImpersonating: () => void;
  completeSetup: (storeId?: string) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      originalAdminUser: null,
      login: (user) => set({ user, originalAdminUser: null }),
      logout: () => set({ user: null, originalAdminUser: null }),
      impersonate: (sellerUser) => set((state) => ({
        originalAdminUser: state.originalAdminUser || state.user,
        user: { ...sellerUser, isAdmin: false } // Force isAdmin false for the session
      })),
      stopImpersonating: () => set((state) => ({
        user: state.originalAdminUser,
        originalAdminUser: null
      })),
      completeSetup: (storeId) => set((state) => ({
        user: state.user ? { ...state.user, is_setup_complete: true, store_id: storeId || state.user.store_id } : null
      })),
    }),
    {
      name: 'tokowa-auth-store',
    }
  )
);

