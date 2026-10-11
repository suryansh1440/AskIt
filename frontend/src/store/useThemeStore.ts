import { create } from "zustand";

export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export interface ThemeState {
  theme: Theme;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  initTheme: () => void;
}

const THEME_STORAGE_KEY = "askit-theme";

/**
 * Helper to apply theme to <html> document root and return the resolved theme.
 */
function applyThemeToDOM(theme: Theme): ResolvedTheme {
  if (typeof window === "undefined") return "light";

  const root = document.documentElement;
  const isDark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  if (isDark) {
    root.classList.add("dark");
    root.style.colorScheme = "dark";
    return "dark";
  } else {
    root.classList.remove("dark");
    root.style.colorScheme = "light";
    return "light";
  }
}

/**
 * Zustand global theme store.
 * Replaces React ThemeContext with high-performance, subscription-based state management.
 */
export const useThemeStore = create<ThemeState>((set, get) => ({
  theme: "system",
  resolvedTheme: "light",

  initTheme: () => {
    if (typeof window === "undefined") return;

    let initialTheme: Theme = "system";
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY) as Theme | null;
      if (stored === "light" || stored === "dark" || stored === "system") {
        initialTheme = stored;
      }
    } catch {}

    const resolved = applyThemeToDOM(initialTheme);
    set({ theme: initialTheme, resolvedTheme: resolved });

    // Listen for OS scheme preference changes when set to 'system'
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleMediaChange = () => {
      if (get().theme === "system") {
        const newResolved = applyThemeToDOM("system");
        set({ resolvedTheme: newResolved });
      }
    };

    mediaQuery.removeEventListener("change", handleMediaChange);
    mediaQuery.addEventListener("change", handleMediaChange);
  },

  setTheme: (newTheme: Theme) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    } catch {}
    const resolved = applyThemeToDOM(newTheme);
    set({ theme: newTheme, resolvedTheme: resolved });
  },

  toggleTheme: () => {
    const currentResolved = get().resolvedTheme;
    const nextTheme: Theme = currentResolved === "dark" ? "light" : "dark";
    get().setTheme(nextTheme);
  },
}));

/**
 * Convenient alias hook for components
 */
export const useTheme = useThemeStore;
