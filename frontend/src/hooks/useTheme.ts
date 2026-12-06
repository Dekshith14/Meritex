import { useState, useEffect, useCallback } from 'react';

export type Theme = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

function resolveTheme(theme: Theme): ResolvedTheme {
  if (typeof window === 'undefined') return 'light';
  if (theme === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return theme;
}

function applyThemeToDOM(theme: Theme): ResolvedTheme {
  const resolved = resolveTheme(theme);
  if (typeof window === 'undefined') return resolved;

  const root = window.document.documentElement;
  const body = window.document.body;

  root.classList.remove('light', 'dark');
  root.classList.add(resolved);
  root.style.colorScheme = resolved;

  root.setAttribute('toggle-theme', resolved);
  if (body) {
    body.setAttribute('toggle-theme', resolved);
  }

  return resolved;
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === 'undefined') return 'light';
    const saved = localStorage.getItem('theme') as Theme | null;
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
    return 'light';
  });

  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(theme));

  const syncTheme = useCallback((nextTheme: Theme, persist = true) => {
    const resolved = applyThemeToDOM(nextTheme);
    setResolvedTheme(resolved);
    if (persist && typeof window !== 'undefined') {
      localStorage.setItem('theme', nextTheme);
      window.dispatchEvent(new CustomEvent('themeChange', { detail: { theme: nextTheme, resolved } }));
    }
  }, []);

  useEffect(() => {
    syncTheme(theme, false);
  }, [theme, syncTheme]);

  // Listen for system color-scheme changes & cross-component themeChange events
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleMediaChange = () => {
      if (theme === 'system') {
        const resolved = applyThemeToDOM('system');
        setResolvedTheme(resolved);
      }
    };

    const handleThemeEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ theme: Theme; resolved: ResolvedTheme }>).detail;
      if (detail?.theme && detail.theme !== theme) {
        setThemeState(detail.theme);
        setResolvedTheme(detail.resolved);
      }
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key === 'theme' && e.newValue) {
        const next = e.newValue as Theme;
        if (next === 'light' || next === 'dark' || next === 'system') {
          setThemeState(next);
          setResolvedTheme(applyThemeToDOM(next));
        }
      }
    };

    mediaQuery.addEventListener('change', handleMediaChange);
    window.addEventListener('themeChange', handleThemeEvent);
    window.addEventListener('storage', handleStorageEvent);

    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
      window.removeEventListener('themeChange', handleThemeEvent);
      window.removeEventListener('storage', handleStorageEvent);
    };
  }, [theme]);

  const setTheme = useCallback(
    (newTheme: Theme) => {
      setThemeState(newTheme);
      syncTheme(newTheme, true);
    },
    [syncTheme]
  );

  const toggleTheme = useCallback(() => {
    const next: Theme = resolvedTheme === 'dark' ? 'light' : 'dark';
    setThemeState(next);
    syncTheme(next, true);
  }, [resolvedTheme, syncTheme]);

  return { theme, resolvedTheme, setTheme, toggleTheme };
}
