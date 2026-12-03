import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import {
  X,
  Plus,
  Trash2,
  Edit2,
  Save,
  Loader2,
  Tags,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Check,
  FileText,
  BookOpen,
} from 'lucide-react';
import {
  DEFAULT_BLOG_CATEGORIES,
  DEFAULT_CASE_STUDY_CATEGORIES,
  getCategories,
  saveCategories,
} from '../../utils/categoryStorage';

const CategoryManagerModal = ({ isOpen, onClose, initialTab = 'blogs' }) => {
  const [activeTab, setActiveTab] = useState(initialTab); // 'blogs' | 'caseStudies'
  const [blogCats, setBlogCats] = useState(DEFAULT_BLOG_CATEGORIES);
  const [studyCats, setStudyCats] = useState(DEFAULT_CASE_STUDY_CATEGORIES);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [newCatInput, setNewCatInput] = useState('');
  const [editingIdx, setEditingIdx] = useState(null);
  const [editingText, setEditingText] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab || 'blogs');
    setLoading(true);
    setEditingIdx(null);
    setNewCatInput('');
    getCategories()
      .then((res) => {
        setBlogCats(res.blogCategories);
        setStudyCats(res.caseStudyCategories);
      })
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const currentList = activeTab === 'blogs' ? blogCats : studyCats;
  const setCurrentList = activeTab === 'blogs' ? setBlogCats : setStudyCats;

  const handleTabSwitch = (tab) => {
    setActiveTab(tab);
    setEditingIdx(null);
    setEditingText('');
    setNewCatInput('');
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newCatInput.trim();
    if (!trimmed) return;
    if (trimmed.toLowerCase() === 'all') {
      toast.error('"All" is included automatically as the default filter.');
      return;
    }
    if (currentList.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      toast.error('This category already exists.');
      return;
    }
    setCurrentList((prev) => [...prev, trimmed]);
    setNewCatInput('');
  };

  const handleStartEdit = (idx, name) => {
    setEditingIdx(idx);
    setEditingText(name);
  };

  const handleSaveEdit = (idx) => {
    const trimmed = editingText.trim();
    if (!trimmed || trimmed.toLowerCase() === 'all') {
      toast.error('Please enter a valid category name.');
      return;
    }
    if (
      currentList.some(
        (c, i) => i !== idx && c.toLowerCase() === trimmed.toLowerCase()
      )
    ) {
      toast.error('Another category already has that name.');
      return;
    }
    setCurrentList((prev) => prev.map((c, i) => (i === idx ? trimmed : c)));
    setEditingIdx(null);
    setEditingText('');
  };

  const handleDelete = (idx) => {
    if (currentList.length <= 1) {
      toast.error('At least one category must remain.');
      return;
    }
    setCurrentList((prev) => prev.filter((_, i) => i !== idx));
    if (editingIdx === idx) setEditingIdx(null);
  };

  const moveItem = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= currentList.length) return;
    const next = [...currentList];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setCurrentList(next);
  };

  const handleReset = () => {
    const label = activeTab === 'blogs' ? 'Blog' : 'Case Study';
    if (!window.confirm(`Reset ${label} categories to defaults?`)) return;
    setCurrentList(
      activeTab === 'blogs'
        ? DEFAULT_BLOG_CATEGORIES
        : DEFAULT_CASE_STUDY_CATEGORIES
    );
    setEditingIdx(null);
    toast.success(`${label} categories reset in draft.`);
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const saved = await saveCategories({
        blogCategories: blogCats,
        caseStudyCategories: studyCats,
      });
      setBlogCats(saved.blogCategories);
      setStudyCats(saved.caseStudyCategories);
      toast.success('Categories saved & published live!');
      onClose();
    } catch (err) {
      console.error('Failed to save categories:', err);
      toast.error(err?.message || 'Failed to save categories.');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl bg-[#0d0e1a] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 sm:px-8 py-5 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-violet-500/15 border border-violet-500/30 text-violet-400 flex items-center justify-center shrink-0">
              <Tags size={22} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Manage Categories
              </h2>
              <p className="text-xs sm:text-sm text-gray-400">
                Add, rename, reorder, or remove categories for Blogs &amp; Case Studies
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Sub-Tabs */}
        <div className="px-6 sm:px-8 pt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex p-1 bg-black/40 rounded-xl border border-white/10 gap-1">
            <button
              type="button"
              onClick={() => handleTabSwitch('blogs')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'blogs'
                  ? 'bg-bloom-primary text-white shadow-md'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <FileText size={15} />
              Blog Categories ({blogCats.length})
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('caseStudies')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                activeTab === 'caseStudies'
                  ? 'bg-bloom-primary text-white shadow-md'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <BookOpen size={15} />
              Case Study Categories ({studyCats.length})
            </button>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white text-xs font-semibold transition-all"
          >
            <RotateCcw size={13} />
            Reset Defaults
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-5">
          {/* Add Category Form */}
          <form onSubmit={handleAdd} className="flex gap-2.5">
            <input
              type="text"
              value={newCatInput}
              onChange={(e) => setNewCatInput(e.target.value)}
              placeholder={`Add new ${activeTab === 'blogs' ? 'blog' : 'case study'} category...`}
              className="flex-1 px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-bloom-primary"
            />
            <button
              type="submit"
              disabled={!newCatInput.trim()}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-bloom-primary hover:bg-bloom-primary/90 disabled:opacity-40 text-white font-bold text-sm transition-all"
            >
              <Plus size={16} />
              Add
            </button>
          </form>

          {/* Note about "All" */}
          <p className="text-[11px] text-gray-400">
            Note: <span className="text-white font-semibold">"All"</span> is always shown first automatically on the website.
          </p>

          {/* Category List */}
          {loading ? (
            <div className="flex items-center justify-center py-12 text-gray-400 gap-2">
              <Loader2 size={20} className="animate-spin text-bloom-primary" />
              <span className="text-sm">Loading categories...</span>
            </div>
          ) : (
            <div className="space-y-2.5">
              {currentList.map((cat, idx) => (
                <div
                  key={`${cat}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-white/20 transition-all"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-white/10 text-gray-300 font-bold text-xs flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>

                    {editingIdx === idx ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveEdit(idx);
                            } else if (e.key === 'Escape') {
                              setEditingIdx(null);
                            }
                          }}
                          autoFocus
                          className="flex-1 px-3 py-1.5 rounded-lg bg-black/50 border border-bloom-primary text-sm text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(idx)}
                          className="p-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600"
                          title="Confirm rename"
                        >
                          <Check size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIdx(null)}
                          className="p-1.5 rounded-lg bg-white/10 text-gray-300 hover:text-white"
                          title="Cancel"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ) : (
                      <span className="text-sm font-semibold text-white truncate">
                        {cat}
                      </span>
                    )}
                  </div>

                  {editingIdx !== idx && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        title="Move Up"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === currentList.length - 1}
                        title="Move Down"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none"
                      >
                        <ArrowDown size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStartEdit(idx, cat)}
                        title="Rename"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-bloom-primary hover:bg-bloom-primary/10"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(idx)}
                        title="Remove"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 px-6 sm:px-8 py-4 border-t border-white/10 bg-white/[0.02]">
          <span className="text-xs text-gray-400">
            Updates Blogs, Blog Editor &amp; Case Studies filters.
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-sm font-semibold transition-colors"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving || loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-bold text-sm shadow-lg shadow-bloom-primary/20 hover:opacity-95 disabled:opacity-50 transition-all"
            >
              {saving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save size={16} />
                  Save All Changes
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CategoryManagerModal;
