import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import {
  X,
  Plus,
  Trash2,
  Save,
  Loader2,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Link2,
  LayoutList,
} from 'lucide-react';
import {
  DEFAULT_FOOTER_DIRECTORY,
  getFooterDirectory,
  saveFooterDirectory,
} from '../../utils/siteContentStorage';

const FooterDirectoryManagerModal = ({ isOpen, onClose }) => {
  const [rows, setRows] = useState(DEFAULT_FOOTER_DIRECTORY);
  const [activeRowId, setActiveRowId] = useState(DEFAULT_FOOTER_DIRECTORY[0].id);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newLabel, setNewLabel] = useState('');
  const [newUrl, setNewUrl] = useState('/services');
  const [newRowLabel, setNewRowLabel] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    getFooterDirectory()
      .then((data) => {
        const list = Array.isArray(data) && data.length > 0 ? data : DEFAULT_FOOTER_DIRECTORY;
        setRows(list);
        setActiveRowId(list[0].id);
      })
      .catch(() => {
        setRows(DEFAULT_FOOTER_DIRECTORY);
        setActiveRowId(DEFAULT_FOOTER_DIRECTORY[0].id);
      })
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const activeRow = rows.find((r) => r.id === activeRowId) || rows[0];

  const handleRowLabelChange = (rowId, value) => {
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, label: value } : r))
    );
  };

  const handleAddRow = (e) => {
    e.preventDefault();
    if (!newRowLabel.trim()) {
      toast.error('Please enter a section title');
      return;
    }
    const created = {
      id: `row-${Date.now()}`,
      label: newRowLabel.trim(),
      items: [],
    };
    setRows((prev) => [...prev, created]);
    setActiveRowId(created.id);
    setNewRowLabel('');
  };

  const handleDeleteRow = (rowId) => {
    if (rows.length <= 1) {
      toast.error('At least one footer section is required');
      return;
    }
    if (!window.confirm('Remove this entire footer directory row?')) return;
    const next = rows.filter((r) => r.id !== rowId);
    setRows(next);
    if (activeRowId === rowId && next.length > 0) {
      setActiveRowId(next[0].id);
    }
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    if (!activeRow) return;
    if (!newLabel.trim()) {
      toast.error('Item label is required');
      return;
    }
    const newItem = {
      id: `item-${Date.now()}`,
      label: newLabel.trim(),
      url: newUrl.trim() || '/services',
    };
    setRows((prev) =>
      prev.map((r) =>
        r.id === activeRow.id ? { ...r, items: [...(r.items || []), newItem] } : r
      )
    );
    setNewLabel('');
    setNewUrl('/services');
  };

  const handleUpdateItem = (itemId, field, value) => {
    if (!activeRow) return;
    setRows((prev) =>
      prev.map((r) =>
        r.id === activeRow.id
          ? {
              ...r,
              items: (r.items || []).map((item) =>
                item.id === itemId ? { ...item, [field]: value } : item
              ),
            }
          : r
      )
    );
  };

  const handleDeleteItem = (itemId) => {
    if (!activeRow) return;
    setRows((prev) =>
      prev.map((r) =>
        r.id === activeRow.id
          ? { ...r, items: (r.items || []).filter((item) => item.id !== itemId) }
          : r
      )
    );
  };

  const handleMoveItem = (index, dir) => {
    if (!activeRow) return;
    const items = activeRow.items || [];
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setRows((prev) =>
      prev.map((r) => (r.id === activeRow.id ? { ...r, items: copy } : r))
    );
  };

  const handleResetDefaults = () => {
    if (!window.confirm('Reset all footer directory sections & links to defaults?')) return;
    setRows(DEFAULT_FOOTER_DIRECTORY);
    setActiveRowId(DEFAULT_FOOTER_DIRECTORY[0].id);
    toast.success('Reset to default footer directory (click Save Changes to publish)');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const cleaned = rows.map((r) => ({
        ...r,
        label: (r.label || '').trim() || 'Section',
        items: (r.items || [])
          .filter((it) => (it.label || '').trim())
          .map((it) => ({
            ...it,
            label: it.label.trim(),
            url: (it.url || '').trim(),
          })),
      }));
      await saveFooterDirectory(cleaned);
      setRows(cleaned);
      toast.success('Footer directory saved and published!');
      onClose();
    } catch (err) {
      console.error(err);
      toast.error('Failed to save footer directory');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-5xl max-h-[90vh] flex flex-col bg-white dark:bg-[#131129] border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden text-slate-900 dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <LayoutList size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold">Manage Footer Directory &amp; Links</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Edit sections, labels, and redirect URLs (internal paths like <code className="text-bloom-primary">/services/accounting-services</code> or full <code className="text-bloom-primary">https://</code> links).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="animate-spin text-bloom-primary" size={28} />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Sidebar: Sections */}
              <div className="lg:col-span-4 space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Footer Sections
                </h3>
                <div className="space-y-2">
                  {rows.map((row) => {
                    const isActive = activeRow?.id === row.id;
                    return (
                      <div
                        key={row.id}
                        className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border cursor-pointer transition-all ${
                          isActive
                            ? 'bg-bloom-primary/10 border-bloom-primary/40 text-bloom-primary dark:text-white'
                            : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20'
                        }`}
                        onClick={() => setActiveRowId(row.id)}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{row.label}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {(row.items || []).length} items
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteRow(row.id);
                          }}
                          title="Delete section"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Add New Section */}
                <form onSubmit={handleAddRow} className="pt-2 flex gap-2">
                  <input
                    type="text"
                    value={newRowLabel}
                    onChange={(e) => setNewRowLabel(e.target.value)}
                    placeholder="New section title..."
                    className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-bloom-primary"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-white/10 text-white text-xs font-semibold hover:bg-bloom-primary transition-colors inline-flex items-center gap-1"
                  >
                    <Plus size={14} /> Add
                  </button>
                </form>
              </div>

              {/* Right Editor: Active Section Items */}
              <div className="lg:col-span-8 space-y-5">
                {activeRow && (
                  <>
                    {/* Section Title Input */}
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        Section Title
                      </label>
                      <input
                        type="text"
                        value={activeRow.label}
                        onChange={(e) => handleRowLabelChange(activeRow.id, e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-bloom-primary"
                      />
                    </div>

                    {/* Add New Item Form */}
                    <form
                      onSubmit={handleAddItem}
                      className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-3"
                    >
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Add Point to &ldquo;{activeRow.label}&rdquo;
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <input
                          type="text"
                          value={newLabel}
                          onChange={(e) => setNewLabel(e.target.value)}
                          placeholder="Label (e.g. Yardi)"
                          className="sm:col-span-5 px-3 py-2 text-xs rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-bloom-primary"
                        />
                        <input
                          type="text"
                          value={newUrl}
                          onChange={(e) => setNewUrl(e.target.value)}
                          placeholder="Redirect URL (e.g. /services/accounting-services)"
                          className="sm:col-span-5 px-3 py-2 text-xs rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-bloom-primary"
                        />
                        <button
                          type="submit"
                          className="sm:col-span-2 px-3 py-2 rounded-xl bg-bloom-primary text-white text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-1"
                        >
                          <Plus size={14} /> Add
                        </button>
                      </div>
                    </form>

                    {/* Existing Items List */}
                    <div className="space-y-2">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Points &amp; Redirect Links ({(activeRow.items || []).length})
                      </div>

                      {(activeRow.items || []).length === 0 ? (
                        <div className="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
                          No items in this section yet. Add one above.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {(activeRow.items || []).map((item, idx) => (
                            <div
                              key={item.id}
                              className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 rounded-xl bg-slate-50/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10"
                            >
                              <input
                                type="text"
                                value={item.label}
                                onChange={(e) => handleUpdateItem(item.id, 'label', e.target.value)}
                                placeholder="Label"
                                className="sm:w-44 px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 focus:outline-none focus:border-bloom-primary"
                              />
                              <div className="flex-1 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 focus-within:border-bloom-primary">
                                <Link2 size={13} className="text-slate-400 shrink-0" />
                                <input
                                  type="text"
                                  value={item.url || ''}
                                  onChange={(e) => handleUpdateItem(item.id, 'url', e.target.value)}
                                  placeholder="/services/... or https://..."
                                  className="w-full text-xs bg-transparent focus:outline-none"
                                />
                              </div>
                              <div className="flex items-center gap-1 self-end sm:self-auto">
                                <button
                                  type="button"
                                  onClick={() => handleMoveItem(idx, -1)}
                                  disabled={idx === 0}
                                  title="Move up"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                                >
                                  <ArrowUp size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMoveItem(idx, 1)}
                                  disabled={idx === (activeRow.items || []).length - 1}
                                  title="Move down"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30"
                                >
                                  <ArrowDown size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteItem(item.id)}
                                  title="Delete item"
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
          >
            <RotateCcw size={14} />
            Reset to Defaults
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue text-white text-xs font-bold shadow-lg shadow-bloom-primary/25 hover:opacity-95 disabled:opacity-60 transition-all"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{saving ? 'Saving...' : 'Save & Publish'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default FooterDirectoryManagerModal;
