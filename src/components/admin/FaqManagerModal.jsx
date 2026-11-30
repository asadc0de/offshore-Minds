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
  HelpCircle,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  Check,
} from 'lucide-react';
import { DEFAULT_FAQS, getFaqs, saveFaqs } from '../../utils/faqStorage';

const FaqManagerModal = ({ isOpen, onClose }) => {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Add / Edit form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [questionInput, setQuestionInput] = useState('');
  const [answerInput, setAnswerInput] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setShowForm(false);
    setEditingId(null);
    getFaqs()
      .then((items) => setFaqs(items))
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const openAddForm = () => {
    setEditingId(null);
    setQuestionInput('');
    setAnswerInput('');
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingId(item.id);
    setQuestionInput(item.q || '');
    setAnswerInput(item.a || '');
    setShowForm(true);
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingId(null);
    setQuestionInput('');
    setAnswerInput('');
  };

  const handleApplyForm = (e) => {
    e.preventDefault();
    const q = questionInput.trim();
    const a = answerInput.trim();
    if (!q || !a) {
      toast.error('Please enter both a question and an answer.');
      return;
    }

    if (editingId) {
      setFaqs((prev) =>
        prev.map((item) => (item.id === editingId ? { ...item, q, a } : item))
      );
      toast.success('FAQ updated in draft. Click "Save All Changes" to publish.');
    } else {
      const newItem = {
        id: `faq-${Date.now()}`,
        q,
        a,
      };
      setFaqs((prev) => [...prev, newItem]);
      toast.success('FAQ added to draft. Click "Save All Changes" to publish.');
    }
    cancelForm();
  };

  const handleDelete = (id) => {
    setFaqs((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) cancelForm();
  };

  const moveItem = (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= faqs.length) return;
    const next = [...faqs];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setFaqs(next);
  };

  const handleResetDefaults = () => {
    if (!window.confirm('Reset FAQs back to the 6 default questions?')) return;
    setFaqs(DEFAULT_FAQS);
    cancelForm();
    toast.success('Default FAQs loaded into draft. Click "Save All Changes" to publish.');
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const saved = await saveFaqs(faqs);
      setFaqs(saved);
      toast.success('FAQs published live to the Contact page!');
      onClose();
    } catch (err) {
      console.error('Failed to save FAQs:', err);
      toast.error(err?.message || 'Failed to save FAQs. Check Firestore permissions.');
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
        className="relative w-full max-w-4xl bg-[#0d0e1a] border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 sm:px-8 py-5 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <HelpCircle size={22} />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                Frequently Asked Questions
              </h2>
              <p className="text-xs sm:text-sm text-gray-400">
                Add, edit, reorder, or remove FAQs shown on the Contact page ({faqs.length} items)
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-5">
          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-bloom-primary hover:bg-bloom-primary/90 text-white font-bold text-sm shadow-lg shadow-bloom-primary/20 transition-all"
            >
              <Plus size={16} />
              Add New FAQ
            </button>

            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-white text-xs font-semibold transition-all"
            >
              <RotateCcw size={14} />
              Reset to Defaults
            </button>
          </div>

          {/* Add / Edit Form */}
          {showForm && (
            <form
              onSubmit={handleApplyForm}
              className="p-5 rounded-2xl bg-white/[0.04] border border-bloom-primary/40 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-bloom-primary">
                  {editingId ? 'Edit FAQ' : 'New FAQ'}
                </h3>
                <button
                  type="button"
                  onClick={cancelForm}
                  className="text-xs text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Question *
                </label>
                <input
                  type="text"
                  value={questionInput}
                  onChange={(e) => setQuestionInput(e.target.value)}
                  placeholder="e.g. What time zone does Offshore Minds work in?"
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-bloom-primary"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Answer *
                </label>
                <textarea
                  rows={4}
                  value={answerInput}
                  onChange={(e) => setAnswerInput(e.target.value)}
                  placeholder="Write a clear, helpful answer..."
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-bloom-primary resize-y"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={cancelForm}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-300 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors"
                >
                  <Check size={14} />
                  {editingId ? 'Update FAQ' : 'Add FAQ'}
                </button>
              </div>
            </form>
          )}

          {/* FAQ List */}
          {loading ? (
            <div className="flex items-center justify-center py-16 text-gray-400 gap-2">
              <Loader2 size={20} className="animate-spin text-bloom-primary" />
              <span className="text-sm">Loading FAQs...</span>
            </div>
          ) : faqs.length === 0 ? (
            <div className="text-center py-14 rounded-2xl border border-dashed border-white/10 text-gray-400">
              <HelpCircle size={32} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">No FAQs added yet. Click "Add New FAQ" to create one.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {faqs.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className={`p-4 rounded-2xl border transition-all ${
                    editingId === item.id
                      ? 'bg-bloom-primary/10 border-bloom-primary/40'
                      : 'bg-white/[0.03] border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <span className="w-7 h-7 rounded-lg bg-white/10 text-gray-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-bold text-white text-sm sm:text-base leading-snug mb-1.5">
                          {item.q}
                        </h4>
                        <p className="text-xs sm:text-sm text-gray-400 leading-relaxed line-clamp-3">
                          {item.a}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveItem(idx, -1)}
                        disabled={idx === 0}
                        title="Move Up"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveItem(idx, 1)}
                        disabled={idx === faqs.length - 1}
                        title="Move Down"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 disabled:opacity-25 disabled:pointer-events-none transition-colors"
                      >
                        <ArrowDown size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        title="Edit FAQ"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-bloom-primary hover:bg-bloom-primary/10 transition-colors"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        title="Delete FAQ"
                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 px-6 sm:px-8 py-4 border-t border-white/10 bg-white/[0.02]">
          <span className="text-xs text-gray-400">
            Changes go live on the Contact page after saving.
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

export default FaqManagerModal;
