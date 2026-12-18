import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import {
  collection,
  getDocs,
  deleteDoc,
  doc,
  getDoc,
  setDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { db } from '../../firebase';
import {
  X,
  Trash2,
  Loader2,
  Star,
  RotateCcw,
  EyeOff,
  Eye,
  MessageSquare,
} from 'lucide-react';

const DEFAULT_CAREER_FEEDBACKS = [
  {
    id: 'fb-1',
    name: 'Aarav Mehta',
    role: 'Senior Financial Analyst',
    tag: 'Growth & Learning',
    rating: 5,
    quote:
      'Working directly with U.S. CRE sponsors on live underwriting and ARGUS models accelerated my learning curve more in one year than three years elsewhere.',
    isDefault: true,
  },
  {
    id: 'fb-2',
    name: 'Sarah Jenkins',
    role: 'Real Estate Accounting Lead',
    tag: 'Work Culture',
    rating: 5,
    quote:
      'Transparent leadership, structured 5-day work weeks, and genuine mentorship. Everyone’s ideas are heard regardless of tenure.',
    isDefault: true,
  },
  {
    id: 'fb-3',
    name: 'Rohan Kapoor',
    role: 'AI & Automation Engineer',
    tag: 'Innovation',
    rating: 5,
    quote:
      'The freedom to experiment with agentic workflows and ship real production tools for global clients makes every week exciting.',
    isDefault: true,
  },
];

const CareerFeedbackManagerModal = ({ isOpen, onClose }) => {
  const [liveItems, setLiveItems] = useState([]);
  const [hiddenDefaultIds, setHiddenDefaultIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadFeedbacks = async () => {
    setLoading(true);
    try {
      const [settingsSnap, fbSnap] = await Promise.all([
        getDoc(doc(db, 'siteSettings', 'careerFeedback')),
        getDocs(query(collection(db, 'careerFeedback'), orderBy('createdAt', 'desc'))),
      ]);

      const hidden =
        settingsSnap.exists() && Array.isArray(settingsSnap.data()?.hiddenDefaultIds)
          ? settingsSnap.data().hiddenDefaultIds
          : [];
      setHiddenDefaultIds(hidden);

      const loaded = fbSnap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        isDefault: false,
      }));
      setLiveItems(loaded);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load career feedbacks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadFeedbacks();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDeleteLive = async (id) => {
    if (!window.confirm('Permanently delete this feedback?')) return;
    setBusyId(id);
    try {
      await deleteDoc(doc(db, 'careerFeedback', id));
      setLiveItems((prev) => prev.filter((item) => item.id !== id));
      toast.success('Feedback deleted');
    } catch (err) {
      console.error(err);
      toast.error('Could not delete feedback');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleDefault = async (id) => {
    setBusyId(id);
    const isHidden = hiddenDefaultIds.includes(id);
    const nextHidden = isHidden
      ? hiddenDefaultIds.filter((item) => item !== id)
      : [...hiddenDefaultIds, id];
    try {
      await setDoc(
        doc(db, 'siteSettings', 'careerFeedback'),
        { hiddenDefaultIds: nextHidden },
        { merge: true }
      );
      setHiddenDefaultIds(nextHidden);
      try {
        localStorage.setItem('career_hidden_default_feedbacks', JSON.stringify(nextHidden));
      } catch (_) {}
      toast.success(isHidden ? 'Default feedback restored' : 'Default feedback hidden');
    } catch (err) {
      console.error(err);
      toast.error('Could not update default feedback visibility');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestoreAllDefaults = async () => {
    setBusyId('restore-all');
    try {
      await setDoc(
        doc(db, 'siteSettings', 'careerFeedback'),
        { hiddenDefaultIds: [] },
        { merge: true }
      );
      setHiddenDefaultIds([]);
      try {
        localStorage.setItem('career_hidden_default_feedbacks', JSON.stringify([]));
      } catch (_) {}
      toast.success('All default feedbacks restored');
    } catch (err) {
      console.error(err);
      toast.error('Could not restore defaults');
    } finally {
      setBusyId(null);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 dark:bg-black/80 backdrop-blur-sm">
      <div className="relative w-full max-w-4xl max-h-[88vh] flex flex-col bg-white dark:bg-[#131129] border border-slate-200 dark:border-white/10 rounded-3xl shadow-2xl overflow-hidden text-slate-900 dark:text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <MessageSquare size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold">Manage Career Feedbacks</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Remove user-submitted reviews or hide/restore default team &amp; candidate voices on the Careers page.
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
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="animate-spin text-bloom-primary" size={28} />
            </div>
          ) : (
            <>
              {/* Submitted Feedbacks */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Submitted Feedbacks ({liveItems.length})
                </h3>

                {liveItems.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
                    No user-submitted career feedbacks yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {liveItems.map((fb) => (
                      <div
                        key={fb.id}
                        className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10"
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm">{fb.name}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {fb.role}
                            </span>
                            {fb.tag && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-bloom-primary/10 text-bloom-primary">
                                {fb.tag}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-0.5 text-amber-400 text-xs">
                              {Array.from({ length: fb.rating || 5 }).map((_, i) => (
                                <Star key={i} size={11} fill="currentColor" />
                              ))}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            &ldquo;{fb.quote}&rdquo;
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteLive(fb.id)}
                          disabled={busyId === fb.id}
                          title="Delete feedback"
                          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                          {busyId === fb.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : (
                            <Trash2 size={13} />
                          )}
                          <span>Remove</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Default Sample Feedbacks */}
              <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Default Sample Feedbacks ({DEFAULT_CAREER_FEEDBACKS.length})
                  </h3>
                  {hiddenDefaultIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRestoreAllDefaults}
                      disabled={busyId === 'restore-all'}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-bloom-primary hover:underline"
                    >
                      <RotateCcw size={12} />
                      <span>Restore All Defaults</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {DEFAULT_CAREER_FEEDBACKS.map((fb) => {
                    const isHidden = hiddenDefaultIds.includes(fb.id);
                    return (
                      <div
                        key={fb.id}
                        className={`flex items-start justify-between gap-4 p-4 rounded-2xl border transition-opacity ${
                          isHidden
                            ? 'bg-slate-100/60 dark:bg-white/[0.01] border-slate-200/60 dark:border-white/5 opacity-60'
                            : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm">{fb.name}</span>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {fb.role}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-200/70 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                              {isHidden ? 'Hidden' : 'Visible'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            &ldquo;{fb.quote}&rdquo;
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleDefault(fb.id)}
                          disabled={busyId === fb.id}
                          className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 ${
                            isHidden
                              ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500 hover:text-white'
                              : 'bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white'
                          }`}
                        >
                          {busyId === fb.id ? (
                            <Loader2 size={13} className="animate-spin" />
                          ) : isHidden ? (
                            <Eye size={13} />
                          ) : (
                            <EyeOff size={13} />
                          )}
                          <span>{isHidden ? 'Restore' : 'Remove'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-4 border-t border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold hover:opacity-90 transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CareerFeedbackManagerModal;
