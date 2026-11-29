import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  getLocalThemeSettings,
  getPageThemeSettings,
  getThemeForPath,
} from '../utils/themeSettingsStorage';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [themeSettings, setThemeSettings] = useState(() => getLocalThemeSettings());
  const [theme, setThemeState] = useState(() => {
    const initial = getLocalThemeSettings();
    if (typeof window !== 'undefined') {
      return getThemeForPath(window.location.pathname, initial) || initial.globalDefault || 'dark';
    }
    return initial.globalDefault || 'dark';
  });

  // Track if user manually toggled on the current pathname so Firestore refresh doesn't override their click
  const manualOverrideRef = useRef({ pathname: null });

  const setTheme = useCallback((t) => setThemeState(t), []);

  // Fetch latest admin-configured theme settings from Firestore on mount
  useEffect(() => {
    let mounted = true;
    getPageThemeSettings().then((remoteSettings) => {
      if (!mounted) return;
      setThemeSettings(remoteSettings);
      if (typeof window !== 'undefined') {
        const currentPath = window.location.pathname;
        if (manualOverrideRef.current.pathname !== currentPath) {
          const resolved = getThemeForPath(currentPath, remoteSettings);
          if (resolved) setThemeState(resolved);
        }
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
    if (typeof window !== 'undefined') {
      manualOverrideRef.current.pathname = window.location.pathname;
    }
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const applyRouteTheme = useCallback(
    (pathname) => {
      if (manualOverrideRef.current.pathname !== pathname) {
        manualOverrideRef.current.pathname = null;
      }
      const resolved = getThemeForPath(pathname, themeSettings);
      if (resolved && manualOverrideRef.current.pathname !== pathname) {
        setThemeState(resolved);
      }
    },
    [themeSettings]
  );

  const updateThemeSettings = useCallback((nextSettings) => {
    setThemeSettings(nextSettings);
    if (typeof window !== 'undefined') {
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
