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
  Star,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  MessageSquareQuote,
} from 'lucide-react';
import {
  DEFAULT_TESTIMONIALS,
  getTestimonials,
  saveTestimonials,
} from '../../utils/siteContentStorage';

const TestimonialsManagerModal = ({ isOpen, onClose }) => {
  const [items, setItems] = useState(DEFAULT_TESTIMONIALS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [text, setText] = useState('');
  const [rating, setRating] = useState(5);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    resetForm();
    getTestimonials()
      .then((list) => setItems(list))
      .catch(() => setItems(DEFAULT_TESTIMONIALS))
      .finally(() => setLoading(false));
  }, [isOpen]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setRole('');
    setText('');
    setRating(5);
  };

  if (!isOpen) return null;

  const handleAddOrUpdate = (e) => {
    e.preventDefault();
    if (!name.trim() || !text.trim()) {
      toast.error('Client name and testimonial text are required');
      return;
    }

    if (editingId) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingId
            ? { ...item, name: name.trim(), role: role.trim(), text: text.trim(), rating }
            : item
        )
      );
      toast.success('Testimonial updated (click Save Changes to publish)');
    } else {
      const newItem = {
        id: `rev-${Date.now()}`,
        name: name.trim(),
        role: role.trim() || 'Client',
        text: text.trim(),
        rating,
      };
      setItems((prev) => [newItem, ...prev]);
      toast.success('Testimonial added (click Save Changes to publish)');
    }
    resetForm();
  };

  const handleEditClick = (item) => {
    setEditingId(item.id);
    setName(item.name || '');
    setRole(item.role || '');
    setText(item.text || '');
    setRating(item.rating || 5);
  };

  const handleDelete = (id) => {
    if (!window.confirm('Remove this testimonial?')) return;
    setItems((prev) => prev.filter((i) => i.id !== id));
    if (editingId === id) resetForm();
  };

  const handleMove = (index, dir) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    [copy[index], copy[nextIdx]] = [copy[nextIdx], copy[index]];
    setItems(copy);
  };

  const handleReset = () => {
    if (!window.confirm('Reset testimonials back to default list?')) return;
    setItems(DEFAULT_TESTIMONIALS);
    resetForm();
    toast.success('Reset to defaults (click Save Changes to publish)');
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await saveTestimonials(items);
      toast.success('Testimonials saved & live on website!');
      onClose();
    } catch (err) {
      toast.error('Failed to save: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-bloom-dark border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-slate-900 dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <MessageSquareQuote size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold">Manage Testimonials</h2>
              <p className="text-xs text-slate-500 dark:text-gray-400">
                Add, edit, reorder, or remove client reviews shown in “What Our Clients Say”
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-studio-scrollbar">
          {/* Add / Edit Form */}
          <form
            onSubmit={handleAddOrUpdate}
            className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-bloom-primary">
                {editingId ? 'Edit Testimonial' : 'Add New Testimonial'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">
                  Client Name &amp; Title *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Brooks Whiteside, CEO"
                  className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-bloom-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">
                  Project / Service Role
                </label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Multifamily Underwriting"
                  className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-bloom-primary"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">
                  Star Rating
                </label>
                <div className="flex items-center gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRating(s)}
                      className="p-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-white/10"
                    >
                      <Star
                        size={16}
                        className={s <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-gray-600'}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">
                Testimonial Quote *
              </label>
              <textarea
                rows="3"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Write the client review..."
                className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-bloom-primary resize-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-bloom-primary text-white text-xs font-bold hover:opacity-90 transition-all inline-flex items-center gap-1.5"
              >
                <Plus size={14} />
                <span>{editingId ? 'Update Item' : 'Add Testimonial'}</span>
              </button>
            </div>
          </form>

          {/* List */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400">
                Testimonials ({items.length})
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="text-xs text-slate-500 hover:text-bloom-primary inline-flex items-center gap-1 font-semibold"
              >
                <RotateCcw size={12} />
                <span>Reset Defaults</span>
              </button>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-slate-400">Loading testimonials...</div>
            ) : (
              <div className="space-y-2.5">
                {items.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold">{item.name}</span>
                        <span className="text-[11px] text-bloom-primary font-medium">{item.role}</span>
                        <span className="inline-flex items-center gap-0.5 text-amber-400">
                          {Array.from({ length: item.rating || 5 }).map((_, i) => (
                            <Star key={i} size={11} className="fill-amber-400" />
                          ))}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-gray-400 line-clamp-2 italic">
                        “{item.text}”
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMove(idx, -1)}
                        disabled={idx === 0}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-bloom-primary disabled:opacity-25"
                        title="Move Up"
                      >
                        <ArrowUp size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMove(idx, 1)}
                        disabled={idx === items.length - 1}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-bloom-primary disabled:opacity-25"
                        title="Move Down"
                      >
                        <ArrowDown size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEditClick(item)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-bloom-primary"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/40 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-semibold hover:bg-slate-300 dark:hover:bg-white/20 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveAll}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue text-white text-xs font-bold hover:opacity-95 transition-all flex items-center gap-1.5 shadow-lg shadow-bloom-primary/20 disabled:opacity-50"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TestimonialsManagerModal;
