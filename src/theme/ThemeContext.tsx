"use client";

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";

export type ThemeMode = "light" | "dark" | "auto";

type ThemeContextType = {
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextType | null>(null);

const STORAGE_KEY = "apsm_theme";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("auto");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");

  const applyTheme = useCallback((mode: ThemeMode) => {
    let resolved: "light" | "dark" = "light";
    if (mode === "dark") {
      resolved = "dark";
    } else if (mode === "light") {
      resolved = "light";
    } else {
      // Auto: read system preference
      const isSystemDark =
        typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
      resolved = isSystemDark ? "dark" : "light";
    }

    setResolvedTheme(resolved);

    if (typeof document !== "undefined") {
      const root = document.documentElement;
      if (resolved === "dark") {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
    }
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
      const initialMode = stored === "light" || stored === "dark" || stored === "auto" ? stored : "auto";
      setThemeState(initialMode);
      applyTheme(initialMode);
    } catch {
      applyTheme("auto");
    }

    // Listen to OS theme changes if on auto
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      const currentStored = window.localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
      if (!currentStored || currentStored === "auto") {
        applyTheme("auto");
      }
    };

    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, [applyTheme]);

  const setTheme = useCallback(
    (newTheme: ThemeMode) => {
      setThemeState(newTheme);
      try {
        window.localStorage.setItem(STORAGE_KEY, newTheme);
      } catch {
        // ignore
      }
      applyTheme(newTheme);
    },
    [applyTheme],
  );

  const value: ThemeContextType = {
    theme,
    resolvedTheme,
    setTheme,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: "auto" as ThemeMode,
      resolvedTheme: "light" as const,
      setTheme: () => {},
    };
  }
  return ctx;
}
