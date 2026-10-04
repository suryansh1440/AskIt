"use client";

import { useEffect } from "react";
import { useAuthStore, AuthState } from "@/store/useAuthStore";

/**
 * Custom hook to consume the global Zustand auth store.
 * Automatically initiates session check on first render.
 */
export function useAuth(): AuthState {
  const store = useAuthStore();

  useEffect(() => {
    // Check session on mount if still in initial loading state
    if (store.isLoading && store.user === null) {
      store.refreshUser();
    }
  }, [store]);

  return store;
}

export { useAuthStore };
