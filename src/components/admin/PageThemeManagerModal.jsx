import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import {
  X,
  Sun,
  Moon,
  Monitor,
  Palette,
  Search,
  RotateCcw,
  Save,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import {
  WEBSITE_PAGES,
  DEFAULT_THEME_SETTINGS,
  getPageThemeSettings,
  savePageThemeSettings,
} from '../../utils/themeSettingsStorage';
import { useTheme } from '../../context/ThemeContext';

const CATEGORIES = ['All', 'Core Pages', 'Services', 'Content & Insights', 'Company & Legal'];

const PageThemeManagerModal = ({ isOpen, onClose }) => {
  const { themeSettings, updateThemeSettings } = useTheme();
  const [draft, setDraft] = useState(themeSettings || DEFAULT_THEME_SETTINGS);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    getPageThemeSettings()
      .then((latest) => setDraft(latest))
      .finally(() => setLoading(false));
  }, [isOpen]);

  const filteredPages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WEBSITE_PAGES.filter((page) => {
      const matchesCat = category === 'All' || page.category === category;
      const matchesSearch =
        !q ||
        page.label.toLowerCase().includes(q) ||
        page.path.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [search, category]);

  const counts = useMemo(() => {
    let dark = 0;
    let light = 0;
    let global = 0;
    WEBSITE_PAGES.forEach((p) => {
      const val = draft.pages?.[p.key];
      if (val === 'dark') dark++;
      else if (val === 'light') light++;
      else global++;
    });
    return { dark, light, global };
  }, [draft]);

  if (!isOpen) return null;

  const setPageTheme = (key, mode) => {
    setDraft((prev) => {
      const nextPages = { ...(prev.pages || {}) };
      if (mode === 'global') {
        delete nextPages[key];
      } else {
        nextPages[key] = mode;
      }
      return { ...prev, pages: nextPages };
    });
  };

  const applyBulk = (mode) => {
    if (mode === 'recommended') {
      setDraft({
        globalDefault: 'dark',
        pages: { ...DEFAULT_THEME_SETTINGS.pages },
      });
      toast.success('Reset to recommended defaults (unsaved)');
      return;
    }
    const nextPages = {};
    WEBSITE_PAGES.forEach((p) => {
      nextPages[p.key] = mode;
    });
    setDraft({ globalDefault: mode, pages: nextPages });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const saved = await savePageThemeSettings(draft);
      updateThemeSettings(saved);
      toast.success('Page theme defaults saved & published!');
      onClose();
    } catch (err) {
      console.error('Failed to save page theme settings:', err);
      toast.error('Could not save theme settings. Check permissions or connection.');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[105] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-[#0f0d24] border border-white/15 shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-5 border-b border-white/10 bg-white/[0.03]">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-bloom-primary/20 border border-bloom-primary/30 flex items-center justify-center text-bloom-primary">
              <Palette size={22} />
            </div>
            <div>
              <h2 className="text-xl font-bold font-heading text-white">
                Page Default Theme Manager
              </h2>
              <p className="text-xs text-gray-400">
                Choose whether each website page opens in Dark or Light mode by default for visitors.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Global Default & Quick Presets */}
        <div className="px-6 py-4 border-b border-white/10 bg-white/[0.02] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Global Fallback:
            </span>
            <div className="inline-flex p-1 rounded-xl bg-black/40 border border-white/10">
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, globalDefault: 'dark' }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  draft.globalDefault === 'dark'
                    ? 'bg-bloom-primary text-white shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Moon size={13} />
                <span>Dark</span>
              </button>
              <button
                type="button"
                onClick={() => setDraft((p) => ({ ...p, globalDefault: 'light' }))}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  draft.globalDefault === 'light'
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Sun size={13} />
                <span>Light</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyBulk('dark')}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 transition-colors"
            >
              All Dark
            </button>
            <button
              type="button"
              onClick={() => applyBulk('light')}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 transition-colors"
            >
              All Light
            </button>
            <button
              type="button"
              onClick={() => applyBulk('recommended')}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw size={12} />
              <span>Recommended</span>
            </button>
          </div>
        </div>

        {/* Search & Category Filters */}
        <div className="px-6 py-3.5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  category === cat
                    ? 'bg-bloom-primary text-white'
                    : 'bg-white/5 text-gray-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search page or path..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-bloom-primary"
            />
          </div>
        </div>

        {/* Page List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2.5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center text-gray-400 gap-3">
              <Loader2 size={28} className="animate-spin text-bloom-primary" />
              <span className="text-sm">Loading page theme settings...</span>
            </div>
          ) : filteredPages.length === 0 ? (
            <div className="py-12 text-center text-sm text-gray-400">
              No pages match "{search}".
            </div>
          ) : (
            filteredPages.map((page) => {
              const currentMode = draft.pages?.[page.key] || 'global';
              const effectiveTheme =
                currentMode === 'global' ? draft.globalDefault : currentMode;
              const canPreview = !page.path.includes(':');

              return (
                <div
                  key={page.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.06] border border-white/10 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-sm text-white">{page.label}</span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white/5 text-gray-400 border border-white/10">
                        {page.path}
                      </span>
                      {canPreview && (
                        <a
                          href={page.path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-gray-400 hover:text-bloom-primary transition-colors"
                          title={`Open ${page.label} in new tab`}
                        >
                          <ExternalLink size={13} />
                        </a>
                      )}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-2">
                      <span>{page.category}</span>
                      <span>•</span>
                      <span>
                        Effective:{' '}
                        <strong
                          className={
                            effectiveTheme === 'light' ? 'text-amber-300' : 'text-indigo-300'
                          }
                        >
                          {effectiveTheme === 'light' ? 'Light Mode' : 'Dark Mode'}
                        </strong>
                      </span>
                    </div>
                  </div>

                  {/* 3-Way Segmented Theme Control */}
                  <div className="inline-flex p-1 rounded-xl bg-black/40 border border-white/10 shrink-0 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setPageTheme(page.key, 'global')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        currentMode === 'global'
                          ? 'bg-white/15 text-white shadow'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Monitor size={12} />
                      <span>Global</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPageTheme(page.key, 'light')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        currentMode === 'light'
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Sun size={12} />
                      <span>Light</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPageTheme(page.key, 'dark')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                        currentMode === 'dark'
                          ? 'bg-bloom-primary text-white shadow'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Moon size={12} />
                      <span>Dark</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-white/10 bg-white/[0.03] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-gray-400 flex items-center gap-3">
            <span>
              <strong className="text-indigo-300">{counts.dark}</strong> Dark
            </span>
            <span>•</span>
            <span>
              <strong className="text-amber-300">{counts.light}</strong> Light
            </span>
            <span>•</span>
            <span>
              <strong className="text-white">{counts.global}</strong> Global ({draft.globalDefault})
            </span>
          </div>

          <div className="flex items-center gap-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-gray-300 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-bloom-primary hover:bg-bloom-primary/90 text-white shadow-lg shadow-bloom-primary/25 flex items-center gap-2 disabled:opacity-60 transition-all"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{saving ? 'Saving...' : 'Save Page Themes'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default PageThemeManagerModal;
