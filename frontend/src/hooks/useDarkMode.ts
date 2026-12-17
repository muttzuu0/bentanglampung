import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'bentang-theme';

type Theme = 'light' | 'dark' | 'system';

function getSystemPreference(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getStoredTheme(): Theme {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return 'system';
}

export function useDarkMode() {
  const [theme, setThemeState] = useState<Theme>(getStoredTheme);
  const [isDark, setIsDark] = useState<boolean>(() => {
    const stored = getStoredTheme();
    return stored === 'system' ? getSystemPreference() : stored === 'dark';
  });

  const applyTheme = useCallback((dark: boolean) => {
    setIsDark(dark);
    if (dark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const setTheme = useCallback(
    (newTheme: Theme) => {
      setThemeState(newTheme);
      localStorage.setItem(STORAGE_KEY, newTheme);
      const dark = newTheme === 'system' ? getSystemPreference() : newTheme === 'dark';
      applyTheme(dark);
      window.dispatchEvent(new Event('theme-changed'));
    },
    [applyTheme],
  );

  const toggleDarkMode = useCallback(() => {
    setTheme(isDark ? 'light' : 'dark');
  }, [isDark, setTheme]);

  useEffect(() => {
    const storedTheme = getStoredTheme();
    const dark = storedTheme === 'system' ? getSystemPreference() : storedTheme === 'dark';
    applyTheme(dark);

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (getStoredTheme() === 'system') {
        applyTheme(e.matches);
      }
    };
    
    const handleThemeChange = () => {
      const currentStored = getStoredTheme();
      setThemeState(currentStored);
      const isNowDark = currentStored === 'system' ? getSystemPreference() : currentStored === 'dark';
      setIsDark(isNowDark);
    };

    mediaQuery.addEventListener('change', handleMediaChange);
    window.addEventListener('theme-changed', handleThemeChange);
    
    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange);
      window.removeEventListener('theme-changed', handleThemeChange);
    };
  }, [applyTheme]);

  return { isDark, theme, setTheme, toggleDarkMode } as const;
}
