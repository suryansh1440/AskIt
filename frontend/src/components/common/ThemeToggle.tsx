"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "@/store/useThemeStore";
import { Sun, Moon, Laptop } from "lucide-react";

interface ThemeToggleProps {
  className?: string;
  showDropdown?: boolean;
}

export function ThemeToggle({
  className = "",
  showDropdown = false,
}: ThemeToggleProps) {
  const { theme, resolvedTheme, toggleTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(false);
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className={`w-8 h-8 rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-white dark:bg-[#121518] opacity-50 ${className}`}
      />
    );
  }

  const isDark = resolvedTheme === "dark";

  if (showDropdown) {
    return (
      <div className="relative inline-block text-left">
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          className={`p-1.5 rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-white dark:bg-[#121518] text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f7f8f8] dark:hover:bg-[#161a1f] transition cursor-pointer flex items-center gap-1.5 ${className}`}
          title="Change theme preference"
          aria-label="Change theme preference"
        >
          {isDark ? (
            <Moon className="w-4 h-4 text-[#34d399]" />
          ) : (
            <Sun className="w-4 h-4 text-[#a96800]" />
          )}
        </button>

        {menuOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setMenuOpen(false)}
            />
            <div className="absolute right-0 mt-1.5 w-32 rounded-xl bg-white dark:bg-[#161a1f] border border-[#e6e8e7] dark:border-[#20252b] shadow-lg py-1 z-50 text-xs">
              <button
                onClick={() => {
                  setTheme("light");
                  setMenuOpen(false);
                }}
                className={`w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[#f7f8f8] dark:hover:bg-[#1d2228] transition ${
                  theme === "light"
                    ? "text-[#10a37f] dark:text-[#34d399] font-medium"
                    : "text-[#5f6663] dark:text-[#9ca5af]"
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </button>
              <button
                onClick={() => {
                  setTheme("dark");
                  setMenuOpen(false);
                }}
                className={`w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[#f7f8f8] dark:hover:bg-[#1d2228] transition ${
                  theme === "dark"
                    ? "text-[#10a37f] dark:text-[#34d399] font-medium"
                    : "text-[#5f6663] dark:text-[#9ca5af]"
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </button>
              <button
                onClick={() => {
                  setTheme("system");
                  setMenuOpen(false);
                }}
                className={`w-full px-3 py-1.5 text-left flex items-center gap-2 hover:bg-[#f7f8f8] dark:hover:bg-[#1d2228] transition ${
                  theme === "system"
                    ? "text-[#10a37f] dark:text-[#34d399] font-medium"
                    : "text-[#5f6663] dark:text-[#9ca5af]"
                }`}
              >
                <Laptop className="w-3.5 h-3.5" />
                <span>System</span>
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`relative p-1.5 rounded-lg border border-[#e6e8e7] dark:border-[#20252b] bg-white dark:bg-[#121518] text-[#5f6663] dark:text-[#9ca5af] hover:text-[#17191c] dark:hover:text-[#f2f4f6] hover:bg-[#f7f8f8] dark:hover:bg-[#1a1f26] transition cursor-pointer group flex items-center justify-center ${className}`}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#fbbf24] transition-transform duration-200 group-hover:rotate-45" />
      ) : (
        <Moon className="w-4 h-4 text-[#5f6663] group-hover:text-[#10a37f] transition-transform duration-200 group-hover:-rotate-12" />
      )}
    </button>
  );
}

export default ThemeToggle;
