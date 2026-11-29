import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

const LOCAL_THEME_SETTINGS_KEY = 'om_page_theme_settings';
const SETTINGS_COLLECTION = 'siteSettings';
const SETTINGS_DOC_ID = 'pageThemes';

/**
 * Canonical list of website pages whose default theme can be configured in Admin.
 */
export const WEBSITE_PAGES = [
  { key: 'home', label: 'Home Page', path: '/', category: 'Core Pages', recommended: 'dark' },
  { key: 'about', label: 'About Us', path: '/about', category: 'Core Pages', recommended: 'dark' },
  { key: 'contact', label: 'Contact Us', path: '/contact', category: 'Core Pages', recommended: 'dark' },
  { key: 'offshoreminds-ai', label: 'OffshoreMinds AI', path: '/offshoreminds-ai', category: 'Core Pages', recommended: 'dark' },

  { key: 'services', label: 'Services Overview', path: '/services', category: 'Services', recommended: 'dark' },
  { key: 'website-services', label: 'Website Services (AI-Fast)', path: '/services/website-services', category: 'Services', recommended: 'dark' },
  { key: 'service-detail', label: 'Service Detail Pages', path: '/services/:serviceId', category: 'Services', recommended: 'dark' },
  { key: 'sub-service-detail', label: 'Sub-Service Detail Pages', path: '/services/:serviceId/sub/:sub', category: 'Services', recommended: 'dark' },

  { key: 'case-studies', label: 'Case Studies', path: '/case-studies', category: 'Content & Insights', recommended: 'dark' },
  { key: 'case-study-detail', label: 'Case Study Detail (Reader)', path: '/case-studies/:id', category: 'Content & Insights', recommended: 'light' },
  { key: 'blogs', label: 'Blogs & Insights', path: '/blogs', category: 'Content & Insights', recommended: 'dark' },
  { key: 'blog-detail', label: 'Blog Article Detail (Reader)', path: '/blogs/:id', category: 'Content & Insights', recommended: 'light' },

  { key: 'careers', label: 'Careers', path: '/careers', category: 'Company & Legal', recommended: 'dark' },
  { key: 'legal', label: 'Legal Pages (Privacy, Terms, Disclaimers)', path: '/privacy-policy', category: 'Company & Legal', recommended: 'dark' },
];

export const DEFAULT_THEME_SETTINGS = {
  globalDefault: 'dark',
  pages: {
    'case-study-detail': 'light',
    'blog-detail': 'light',
  },
};

export const getLocalThemeSettings = () => {
  try {
    const raw = localStorage.getItem(LOCAL_THEME_SETTINGS_KEY);
    if (!raw) return DEFAULT_THEME_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      globalDefault: parsed?.globalDefault === 'light' ? 'light' : 'dark',
      pages: { ...DEFAULT_THEME_SETTINGS.pages, ...(parsed?.pages || {}) },
    };
  } catch {
    return DEFAULT_THEME_SETTINGS;
  }
};

export const setLocalThemeSettings = (settings) => {
  try {
    localStorage.setItem(LOCAL_THEME_SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Error caching theme settings:', e);
  }
};

/**
 * Fetch site-wide page theme settings from Firestore (with localStorage fallback).
 */
export const getPageThemeSettings = async () => {
  const cached = getLocalThemeSettings();
  try {
    const snap = await getDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID));
    if (snap.exists()) {
      const data = snap.data();
      const merged = {
        globalDefault: data?.globalDefault === 'light' ? 'light' : 'dark',
        pages: { ...(data?.pages || {}) },
      };
      setLocalThemeSettings(merged);
      return merged;
    }
  } catch (e) {
    console.warn('Could not fetch page theme settings from Firestore, using cache:', e);
  }
  return cached;
};

/**
 * Persist page theme settings to Firestore and localStorage.
 */
export const savePageThemeSettings = async (settings) => {
  const normalized = {
    globalDefault: settings?.globalDefault === 'light' ? 'light' : 'dark',
    pages: { ...(settings?.pages || {}) },
  };
  setLocalThemeSettings(normalized);

  await setDoc(
    doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID),
    {
      ...normalized,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return normalized;
};

/**
 * Map a URL pathname to a canonical page key in WEBSITE_PAGES.
 * Returns null for /admin routes so admin portal styling stays untouched.
 */
export const resolveRouteKey = (pathname = '/') => {
  const path = (pathname || '/').toLowerCase().replace(/\/+$/, '') || '/';

  if (path.startsWith('/admin')) return null;
  if (path === '/') return 'home';
  if (path === '/about') return 'about';
  if (path === '/contact') return 'contact';
  if (path === '/offshoreminds-ai') return 'offshoreminds-ai';
  if (path === '/services') return 'services';
  if (path === '/services/website-services') return 'website-services';
  if (/^\/services\/[^/]+\/sub\/[^/]+/.test(path)) return 'sub-service-detail';
  if (/^\/services\/[^/]+$/.test(path)) return 'service-detail';
  if (path === '/case-studies') return 'case-studies';
  if (path.startsWith('/case-studies/')) return 'case-study-detail';
  if (path === '/blogs') return 'blogs';
  if (path.startsWith('/blogs/')) return 'blog-detail';
  if (path === '/careers' || path.startsWith('/careers/')) return 'careers';
  if (
    path === '/privacy-policy' ||
    path === '/terms-and-conditions' ||
    path === '/disclaimers'
  ) {
    return 'legal';
  }

  return 'default';
};

/**
 * Resolve the effective theme ('dark' | 'light') for a given pathname.
 */
export const getThemeForPath = (pathname, settings = DEFAULT_THEME_SETTINGS) => {
  const key = resolveRouteKey(pathname);
  if (!key) return null; // e.g. /admin routes

  const globalDefault = settings?.globalDefault === 'light' ? 'light' : 'dark';
  if (key === 'default') return globalDefault;

  const pageSetting = settings?.pages?.[key];
  if (pageSetting === 'light' || pageSetting === 'dark') {
    return pageSetting;
  }
  return globalDefault;
};
