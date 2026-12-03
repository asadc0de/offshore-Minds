import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  getLocalThemeSettings,
  getPageThemeSettings,
  getThemeForPath,
} from '../utils/themeSettingsStorage';

const ThemeContext = createContext();
const USER_THEME_PREF_KEY = 'om_user_theme_preference';

const getUserThemePref = () => {
  try {
    const val = localStorage.getItem(USER_THEME_PREF_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
};

export const ThemeProvider = ({ children }) => {
  const [themeSettings, setThemeSettings] = useState(() => getLocalThemeSettings());
  const [theme, setThemeState] = useState(() => {
    const userPref = getUserThemePref();
    if (userPref) return userPref;
    const initial = getLocalThemeSettings();
    if (typeof window !== 'undefined') {
      return getThemeForPath(window.location.pathname, initial) || initial.globalDefault || 'dark';
    }
    return initial.globalDefault || 'dark';
  });

  // Track if user manually toggled so Firestore/route changes don't override their preference
  const manualOverrideRef = useRef({ active: Boolean(getUserThemePref()) });

  const setTheme = useCallback((t) => setThemeState(t), []);

  // Fetch latest admin-configured theme settings from Firestore on mount
  useEffect(() => {
    let mounted = true;
    getPageThemeSettings().then((remoteSettings) => {
      if (!mounted) return;
      setThemeSettings(remoteSettings);
      if (typeof window !== 'undefined' && !manualOverrideRef.current.active && !getUserThemePref()) {
        const resolved = getThemeForPath(window.location.pathname, remoteSettings);
        if (resolved) setThemeState(resolved);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      root.style.colorScheme = 'light';
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    manualOverrideRef.current.active = true;
    setThemeState((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(USER_THEME_PREF_KEY, next);
      } catch {}
      return next;
    });
  }, []);

  const applyRouteTheme = useCallback(
    (pathname) => {
      if (manualOverrideRef.current.active || getUserThemePref()) return;
      const resolved = getThemeForPath(pathname, themeSettings);
      if (resolved) {
        setThemeState(resolved);
      }
    },
    [themeSettings]
  );

  const updateThemeSettings = useCallback((nextSettings) => {
    setThemeSettings(nextSettings);
    if (typeof window !== 'undefined' && !manualOverrideRef.current.active && !getUserThemePref()) {
      const resolved = getThemeForPath(window.location.pathname, nextSettings);
      if (resolved) setThemeState(resolved);
    }
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        setTheme,
        themeSettings,
        updateThemeSettings,
        applyRouteTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
