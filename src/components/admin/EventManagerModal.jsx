import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { toast } from 'react-hot-toast';
import {
  X, Plus, Trash2, Edit2, Calendar, Sparkles, Upload, Loader2,
  Clock, Megaphone, LayoutTemplate, Eye, Code2
} from 'lucide-react';
import {
  getAllEvents,
  saveEvent,
  deleteEvent,
  isEventCurrentlyActive,
} from '../../utils/eventStorage';
import { uploadToCloudinary } from '../../utils/cloudinary';
import {
  PromoBanner,
  PromoPopup,
  EVENT_TYPE_META,
  CustomSvgIllustration,
  sanitizeSvg,
} from '../common/SitePromoOverlay';

const DEFAULT_BTN_TEXTS = new Set(
  Object.values(EVENT_TYPE_META).map((m) => m.defaultBtnText)
);

const DEFAULT_FORM = {
  title: '',
  description: '',
  eventType: 'offer',
  displayMode: 'popup', // 'popup' | 'banner'
  imageUrl: '',
  customSvg: '',
  discountCode: '',
  countdownLabel: '',
  btnText: 'Claim Offer',
  btnUrl: '/contact',
  startDate: '',
  endDate: '',
  secondsToStay: 12,
  showOncePerSession: true,
  showCountdown: true,
  accentColor: 'purple',
  isActive: true,
};

const EventManagerModal = ({ isOpen, onClose }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [previewEvent, setPreviewEvent] = useState(null);
  const [previewNowMs, setPreviewNowMs] = useState(() => Date.now());
  const [previewCopied, setPreviewCopied] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const list = await getAllEvents();
      setEvents(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadEvents();
      setShowForm(false);
      setEditingId(null);
      setPreviewEvent(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!previewEvent) return;
    setPreviewNowMs(Date.now());
    const id = setInterval(() => setPreviewNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [previewEvent]);

  if (!isOpen) return null;

  const handlePreviewCopyCode = () => {
    if (!previewEvent?.discountCode) return;
    navigator.clipboard.writeText(previewEvent.discountCode).then(() => {
      setPreviewCopied(true);
      setTimeout(() => setPreviewCopied(false), 2000);
    });
  };

  const openNewForm = () => {
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const localEnd = new Date(nextWeek.getTime() - nextWeek.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);

    setEditingId(null);
    setForm({ ...DEFAULT_FORM, endDate: localEnd });
    setShowForm(true);
  };

  const openEditForm = (ev) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title || '',
      description: ev.description || '',
      eventType: ev.eventType || 'offer',
      displayMode: ev.displayMode || 'popup',
      imageUrl: ev.imageUrl || '',
      customSvg: ev.customSvg || '',
      discountCode: ev.discountCode || '',
      countdownLabel: ev.countdownLabel || '',
      btnText: ev.btnText ?? '',
      btnUrl: ev.btnUrl || '/contact',
      startDate: ev.startDate || '',
      endDate: ev.endDate || '',
      secondsToStay: ev.secondsToStay ?? 12,
      showOncePerSession: ev.showOncePerSession !== false,
      showCountdown: ev.showCountdown !== false,
      accentColor: ev.accentColor || 'purple',
      isActive: ev.isActive !== false,
    });
    setShowForm(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadToCloudinary(file);
      setForm((p) => ({ ...p, imageUrl: url }));
      toast.success('Event image uploaded!');
    } catch {
      toast.error('Image upload failed');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSvgFileUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const clean = sanitizeSvg(content);
      if (!clean) {
        toast.error('Selected file does not contain valid <svg> markup');
        return;
      }
      setForm((p) => ({ ...p, customSvg: clean }));
      toast.success('Custom SVG loaded!');
    };
    reader.onerror = () => toast.error('Failed to read SVG file');
    reader.readAsText(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Title is required');
      return;
    }
    if (form.customSvg.trim() && !sanitizeSvg(form.customSvg)) {
      toast.error('Custom SVG must contain valid <svg>...</svg> markup');
      return;
    }
    try {
      await saveEvent(
        {
          ...form,
          title: form.title.trim(),
          description: form.description.trim(),
          customSvg: form.customSvg.trim() ? sanitizeSvg(form.customSvg) : '',
          secondsToStay: Number(form.secondsToStay) || 0,
        },
        editingId
      );
      toast.success(editingId ? 'Event updated!' : 'Event created!');
      setShowForm(false);
      setEditingId(null);
      loadEvents();
    } catch (err) {
      toast.error('Failed to save event: ' + err.message);
    }
  };

  const handleToggleActive = async (ev) => {
    await saveEvent({ ...ev, isActive: ev.isActive === false }, ev.id);
    toast.success(ev.isActive === false ? 'Event enabled' : 'Event paused');
    loadEvents();
  };

  const handleDelete = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}"?`)) return;
    await deleteEvent(ev.id);
    toast.success('Event deleted');
    loadEvents();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-bloom-dark border border-white/15 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-bloom-primary/15 text-bloom-primary flex items-center justify-center">
              <Megaphone size={18} />
            </div>
            <div>
              <h2 className="text-lg font-bold">Site Events, Offers & Popups</h2>
              <p className="text-xs text-gray-400">
                Create scheduled top headline banners or 1st-visit popups across the entire site.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {showForm ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-bloom-blue">
                  {editingId ? 'Edit Site Event / Offer' : 'Create Site Event / Offer'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-xs text-gray-400 hover:text-white underline"
                >
                  ← Back to Events List
                </button>
              </div>

              {/* Display Mode & Event Type */}
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Display Style</label>
                  <select
                    value={form.displayMode}
                    onChange={(e) => setForm((p) => ({ ...p, displayMode: e.target.value }))}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-semibold"
                  >
                    <option value="popup">Popup Modal (1st Visit / Timed)</option>
                    <option value="banner">Top Headline Banner</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Event Category</label>
                  <select
                    value={form.eventType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setForm((p) => {
                        const shouldAutoBtn = !p.btnText || DEFAULT_BTN_TEXTS.has(p.btnText);
                        return {
                          ...p,
                          eventType: nextType,
                          btnText: shouldAutoBtn
                            ? (EVENT_TYPE_META[nextType]?.defaultBtnText || 'Learn More')
                            : p.btnText,
                        };
                      });
                    }}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-semibold"
                  >
                    <option value="offer">Special Offer</option>
                    <option value="discount">Discount</option>
                    <option value="celebration">Celebration</option>
                    <option value="holiday">Holiday</option>
                    <option value="update">Update / News</option>
                    <option value="invitation">Invitation</option>
                    <option value="event">Announcement / Event</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Accent Color</label>
                  <select
                    value={form.accentColor}
                    onChange={(e) => setForm((p) => ({ ...p, accentColor: e.target.value }))}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-semibold"
                  >
                    <option value="purple">Purple / Blue</option>
                    <option value="emerald">Emerald Green</option>
                    <option value="amber">Amber / Gold</option>
                    <option value="rose">Rose / Red</option>
                  </select>
                </div>
              </div>

              {/* Title & Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. Holiday Special: 20% Off Dedicated Underwriting Pods"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Short description of the offer, holiday notice, or discount..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm"
                />
              </div>

              {/* Optional Image (especially for Popup) */}
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Image URL (Optional, shown in Popup)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="url"
                    value={form.imageUrl}
                    onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                    placeholder="https://... (optional)"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 cursor-pointer px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold">
                    {uploadingImg ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    <span>{uploadingImg ? 'Uploading...' : 'Upload Image'}</span>
                    <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Custom SVG Icon / Illustration (Popup) */}
              {form.displayMode === 'popup' && (
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-200">
                        <Code2 size={14} className="text-bloom-primary" />
                        <span>Custom SVG Icon / Illustration (Optional)</span>
                      </label>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Replaces the default popup illustration. Upload an .svg file or paste &lt;svg&gt; code below.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-xl bg-bloom-primary/20 hover:bg-bloom-primary/30 text-bloom-primary text-xs font-bold transition-colors">
                        <Upload size={13} />
                        <span>Upload .SVG</span>
                        <input
                          type="file"
                          accept=".svg,image/svg+xml"
                          onChange={handleSvgFileUpload}
                          className="hidden"
                        />
                      </label>
                      {form.customSvg && (
                        <button
                          type="button"
                          onClick={() => setForm((p) => ({ ...p, customSvg: '' }))}
                          className="px-2.5 py-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-300 text-xs font-semibold transition-colors"
                        >
                          Clear SVG
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-[1fr_112px] gap-3 items-stretch">
                    <textarea
                      rows={4}
                      value={form.customSvg}
                      onChange={(e) => setForm((p) => ({ ...p, customSvg: e.target.value }))}
                      placeholder='<svg viewBox="0 0 24 24" fill="none" ...>...</svg>'
                      className="w-full bg-black/40 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-mono text-gray-200 placeholder:text-gray-500"
                    />
                    <div className="rounded-xl bg-black/40 border border-white/10 flex flex-col items-center justify-center p-2 min-h-[96px]">
                      {sanitizeSvg(form.customSvg) ? (
                        <CustomSvgIllustration svg={form.customSvg} className="w-16 h-16" />
                      ) : (
                        <span className="text-[10px] text-gray-500 text-center leading-tight">
                          {form.customSvg.trim() ? 'Invalid <svg>' : 'SVG Preview'}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Start & End Duration */}
              <div className="grid sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Start Date & Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={form.startDate}
                    onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">Leave blank to start immediately.</p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-gray-300">End Date & Time (Auto-End)</label>
                    <div className="flex gap-1">
                      {[
                        { label: '+24h', days: 1 },
                        { label: '+3d', days: 3 },
                        { label: '+7d', days: 7 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            const dt = new Date(Date.now() + p.days * 86400000);
                            const iso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
                              .toISOString()
                              .slice(0, 16);
                            setForm((prev) => ({ ...prev, endDate: iso }));
                          }}
                          className="px-1.5 py-0.5 rounded bg-bloom-primary/20 text-bloom-primary text-[10px] font-bold"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="datetime-local"
                    value={form.endDate}
                    onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">Automatically hides from site when reached.</p>
                </div>
              </div>

              {/* Popup Duration (Seconds to Stay), Promo Code, CTA */}
              <div className="grid sm:grid-cols-4 gap-3">
                {form.displayMode === 'popup' && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Seconds to Stay
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={300}
                      value={form.secondsToStay}
                      onChange={(e) => setForm((p) => ({ ...p, secondsToStay: e.target.value }))}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs"
                    />
                    <span className="text-[10px] text-gray-400">0 = manual close</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Promo Code (Opt.)</label>
                  <input
                    type="text"
                    value={form.discountCode}
                    onChange={(e) => setForm((p) => ({ ...p, discountCode: e.target.value }))}
                    placeholder="HOLIDAY20"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs font-mono uppercase"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Button Text (Opt.)</label>
                  <input
                    type="text"
                    value={form.btnText}
                    onChange={(e) => setForm((p) => ({ ...p, btnText: e.target.value }))}
                    placeholder={EVENT_TYPE_META[form.eventType]?.defaultBtnText || 'Learn More'}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Button URL</label>
                  <input
                    type="text"
                    value={form.btnUrl}
                    onChange={(e) => setForm((p) => ({ ...p, btnUrl: e.target.value }))}
                    placeholder="/contact"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs"
                  />
                </div>

                {form.showCountdown && (
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Countdown Label (Optional, defaults to "{EVENT_TYPE_META[form.eventType]?.countdownLabel || 'Ends In'}")
                    </label>
                    <input
                      type="text"
                      value={form.countdownLabel}
                      onChange={(e) => setForm((p) => ({ ...p, countdownLabel: e.target.value }))}
                      placeholder={`Auto: ${EVENT_TYPE_META[form.eventType]?.countdownLabel || 'Ends In'} (or type custom e.g. Event Starts In)`}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                )}
              </div>

              {/* Checkboxes */}
              <div className="flex flex-wrap gap-5 text-xs pt-1">
                {form.displayMode === 'popup' && (
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.showOncePerSession}
                      onChange={(e) => setForm((p) => ({ ...p, showOncePerSession: e.target.checked }))}
                      className="rounded accent-bloom-primary"
                    />
                    <span>Show on 1st Visit Only (per session)</span>
                  </label>
                )}
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.showCountdown}
                    onChange={(e) => setForm((p) => ({ ...p, showCountdown: e.target.checked }))}
                    className="rounded accent-bloom-primary"
                  />
                  <span>Show Live Countdown</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((p) => ({ ...p, isActive: e.target.checked }))}
                    className="rounded accent-bloom-primary"
                  />
                  <span>Enabled</span>
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPreviewEvent({ ...form, id: editingId || 'preview' })}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold mr-auto"
                >
                  <Eye size={14} /> Preview
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-5 py-2.5 rounded-xl bg-white/10 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-bloom-primary text-bloom-dark font-bold text-xs hover:bg-white transition-colors"
                >
                  {editingId ? 'Save Changes' : 'Publish Event'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">
                  {events.length} configured event{events.length === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  onClick={openNewForm}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-bloom-primary text-bloom-dark font-bold text-xs hover:bg-white transition-colors"
                >
                  <Plus size={15} /> Create Event / Offer
                </button>
              </div>

              {loading ? (
                <div className="py-12 text-center text-gray-400 text-sm">Loading events...</div>
              ) : events.length === 0 ? (
                <div className="py-14 text-center border border-dashed border-white/10 rounded-2xl text-gray-400">
                  <Sparkles size={28} className="mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No site-wide offers, holidays, or popups yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {events.map((ev) => {
                    const liveNow = isEventCurrentlyActive(ev);
                    return (
                      <div
                        key={ev.id}
                        className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold uppercase">
                              {ev.displayMode === 'banner' ? 'Top Banner' : '1st Visit Popup'}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-bloom-primary/20 text-bloom-primary text-[10px] font-bold uppercase">
                              {ev.eventType || 'offer'}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              liveNow
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : ev.isActive === false
                                ? 'bg-gray-500/20 text-gray-400'
                                : 'bg-amber-500/20 text-amber-400'
                            }`}>
                              {liveNow ? 'Live Now' : ev.isActive === false ? 'Paused' : 'Scheduled / Ended'}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm text-white truncate">{ev.title}</h4>
                          <p className="text-xs text-gray-400 flex items-center gap-3 flex-wrap">
                            {ev.endDate && (
                              <span className="inline-flex items-center gap-1">
                                <Clock size={11} /> Ends: {new Date(ev.endDate).toLocaleString()}
                              </span>
                            )}
                            {ev.displayMode === 'popup' && (
                              <span>Stays: {ev.secondsToStay > 0 ? `${ev.secondsToStay}s` : 'Until closed'}</span>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setPreviewEvent(ev)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-bloom-primary/15 hover:bg-bloom-primary/25 text-bloom-primary text-xs font-semibold"
                            title="Preview"
                          >
                            <Eye size={13} /> Preview
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(ev)}
                            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-xs font-semibold"
                          >
                            {ev.isActive === false ? 'Enable' : 'Pause'}
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditForm(ev)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300"
                            title="Edit"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(ev)}
                            className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-400"
                            title="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {previewEvent &&
        typeof document !== 'undefined' &&
        createPortal(
          previewEvent.displayMode === 'banner' ? (
            <div
              className="fixed inset-0 z-[110] bg-black/70 backdrop-blur-sm flex flex-col"
              onClick={() => setPreviewEvent(null)}
            >
              <div onClick={(e) => e.stopPropagation()}>
                <PromoBanner
                  event={previewEvent}
                  nowMs={previewNowMs}
                  copied={previewCopied}
                  onCopyCode={handlePreviewCopyCode}
                  onClose={() => setPreviewEvent(null)}
                  isPreview
                />
              </div>
              <div className="flex-1 flex items-center justify-center p-4 pointer-events-none">
                <div className="px-4 py-2 rounded-full bg-black/75 border border-white/15 text-xs text-gray-300 font-semibold">
                  Top Banner Preview, click anywhere outside to close
                </div>
              </div>
            </div>
          ) : (
            <PromoPopup
              event={previewEvent}
              remainingSec={Number(previewEvent.secondsToStay) > 0 ? Number(previewEvent.secondsToStay) : null}
              nowMs={previewNowMs}
              copied={previewCopied}
              onCopyCode={handlePreviewCopyCode}
              onClose={() => setPreviewEvent(null)}
              isPreview
            />
          ),
          document.body
        )}
    </div>
  );
};

export default EventManagerModal;
