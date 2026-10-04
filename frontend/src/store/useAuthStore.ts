import { create } from "zustand";
import {
  User,
  getCurrentUser,
  loginUser,
  registerUser,
  logoutUser,
} from "@/lib/auth";

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

/**
 * Zustand global authentication store.
 * Manages user identity, session loading, and authentication actions.
 */
export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,

  refreshUser: async () => {
    try {
      const user = await getCurrentUser();
      set({ user, isLoading: false });
    } catch {
      set({ user: null, isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    const user = await loginUser(email, password);
    set({ user, isLoading: false });
  },

  register: async (email: string, password: string, fullName?: string) => {
    const user = await registerUser(email, password, fullName);
    set({ user, isLoading: false });
  },

  logout: async () => {
    try {
      await logoutUser();
    } finally {
      set({ user: null, isLoading: false });
    }
  },
}));
