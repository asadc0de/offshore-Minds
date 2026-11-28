import { useState, useEffect, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { X, ArrowRight, Copy, Check, Gift, Tag, Calendar, Sparkles, Clock } from 'lucide-react';
import { getAllEvents, isEventCurrentlyActive } from '../../utils/eventStorage';

const ACCENT_MAP = {
  purple: {
    banner: 'bg-gradient-to-r from-indigo-600 via-bloom-primary to-blue-600 text-white',
    badge: 'bg-bloom-primary text-white',
    btn: 'bg-gradient-to-r from-bloom-primary to-bloom-blue text-white',
    border: 'border-bloom-primary/40',
  },
  emerald: {
    banner: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white',
    badge: 'bg-emerald-600 text-white',
    btn: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white',
    border: 'border-emerald-500/40',
  },
  amber: {
    banner: 'bg-gradient-to-r from-amber-600 via-orange-500 to-rose-500 text-white',
    badge: 'bg-amber-600 text-white',
    btn: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
    border: 'border-amber-500/40',
  },
  rose: {
    banner: 'bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 text-white',
    badge: 'bg-rose-600 text-white',
    btn: 'bg-gradient-to-r from-rose-500 to-pink-500 text-white',
    border: 'border-rose-500/40',
  },
};

const formatCountdown = (endDate, nowMs) => {
  if (!endDate) return null;
  const endMs = new Date(endDate).getTime();
  if (Number.isNaN(endMs) || endMs <= nowMs) return null;
  const diff = endMs - nowMs;
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff / 3600000) % 24);
  const m = Math.floor((diff / 60000) % 60);
  const s = Math.floor((diff / 1000) % 60);
  return { d, h, m, s };
};

const SitePromoOverlay = () => {
  const location = useLocation();
  const [events, setEvents] = useState([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [dismissedIds, setDismissedIds] = useState(() => new Set());
  const [popupRemainingSec, setPopupRemainingSec] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const isAdminRoute = location.pathname.startsWith('/admin');

  // Fetch events on mount and whenever admin updates them
  useEffect(() => {
    const load = async () => {
      try {
        const list = await getAllEvents();
        setEvents(list);
      } catch {}
    };
    load();
    window.addEventListener('om-events-updated', load);
    return () => window.removeEventListener('om-events-updated', load);
  }, []);

  // 1-second clock for auto-start, auto-end, and live countdown
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const activeEvents = useMemo(
    () => events.filter((ev) => isEventCurrentlyActive(ev, nowMs)),
    [events, nowMs]
  );

  // Pick top active banner (if not dismissed)
  const activeBanner = useMemo(
    () =>
      activeEvents.find(
        (ev) => ev.displayMode === 'banner' && !dismissedIds.has(ev.id)
      ) || null,
    [activeEvents, dismissedIds]
  );

  // Pick first active popup (1st visit check + not dismissed)
  const activePopup = useMemo(
    () =>
      activeEvents.find((ev) => {
        if (ev.displayMode !== 'popup') return false;
        if (dismissedIds.has(ev.id)) return false;
        if (ev.showOncePerSession !== false) {
          try {
            if (sessionStorage.getItem(`om_promo_seen_${ev.id}`) === '1') {
              return false;
            }
          } catch {}
        }
        return true;
      }) || null,
    [activeEvents, dismissedIds]
  );

  // Initialize & tick "secondsToStay" auto-close timer for popup
  useEffect(() => {
    if (!activePopup || isAdminRoute) {
      setPopupRemainingSec(null);
      return;
    }

    const staySec = Number(activePopup.secondsToStay);
    if (!staySec || staySec <= 0) {
      setPopupRemainingSec(null);
      return;
    }

    setPopupRemainingSec(staySec);
    const interval = setInterval(() => {
      setPopupRemainingSec((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearInterval(interval);
          handleDismissPopup(activePopup);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activePopup?.id, isAdminRoute]);

  const handleDismissBanner = (ev) => {
    setDismissedIds((prev) => new Set([...prev, ev.id]));
  };

  const handleDismissPopup = (ev) => {
    if (ev.showOncePerSession !== false) {
      try {
        sessionStorage.setItem(`om_promo_seen_${ev.id}`, '1');
      } catch {}
    }
    setDismissedIds((prev) => new Set([...prev, ev.id]));
  };

  const handleCopyCode = (ev) => {
    if (!ev.discountCode) return;
    navigator.clipboard.writeText(ev.discountCode).then(() => {
      setCopiedId(ev.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  if (isAdminRoute) return null;

  const bannerAccent = activeBanner ? (ACCENT_MAP[activeBanner.accentColor] || ACCENT_MAP.purple) : null;
  const bannerCountdown = activeBanner?.showCountdown !== false ? formatCountdown(activeBanner?.endDate, nowMs) : null;

  const popupAccent = activePopup ? (ACCENT_MAP[activePopup.accentColor] || ACCENT_MAP.purple) : null;
  const popupCountdown = activePopup?.showCountdown !== false ? formatCountdown(activePopup?.endDate, nowMs) : null;
  const PopupIcon = activePopup?.eventType === 'holiday' ? Gift : activePopup?.eventType === 'discount' ? Tag : Sparkles;

  return (
    <>
      {/* ── TOP HEADLINE BANNER ────────────────────────────────────────────── */}
      {activeBanner && (
        <div className={`relative z-[60] w-full ${bannerAccent.banner} px-4 py-2.5 shadow-md`}>
          <div className="container mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5 flex-wrap flex-1 min-w-0">
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-white font-extrabold text-[10px] uppercase tracking-wider shrink-0">
                {activeBanner.eventType || 'Offer'}
              </span>
              <span className="font-bold truncate">{activeBanner.title}</span>
              {activeBanner.description && (
                <span className="hidden md:inline text-white/90 truncate max-w-md">
                  — {activeBanner.description}
                </span>
              )}
              {activeBanner.discountCode && (
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeBanner)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/25 hover:bg-black/35 font-mono text-[11px] font-bold"
                >
                  <span>{activeBanner.discountCode}</span>
                  {copiedId === activeBanner.id ? <Check size={12} /> : <Copy size={11} />}
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {bannerCountdown && (
                <span className="hidden sm:inline-flex items-center gap-1 font-mono text-xs bg-black/20 px-2.5 py-1 rounded-lg">
                  <Clock size={12} />
                  {bannerCountdown.d}d {String(bannerCountdown.h).padStart(2, '0')}h:{String(bannerCountdown.m).padStart(2, '0')}m:{String(bannerCountdown.s).padStart(2, '0')}s
                </span>
              )}
              {activeBanner.btnText && (
                <Link
                  to={activeBanner.btnUrl || '/contact'}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white text-slate-900 font-bold text-xs hover:bg-white/90 transition-colors"
                >
                  <span>{activeBanner.btnText}</span>
                  <ArrowRight size={12} />
                </Link>
              )}
              <button
                type="button"
                onClick={() => handleDismissBanner(activeBanner)}
                aria-label="Close announcement"
                className="p-1 rounded-lg hover:bg-white/20 transition-colors"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 1ST-VISIT / TIMED POPUP MODAL ──────────────────────────────────── */}
      {activePopup && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fadeIn"
          onClick={() => handleDismissPopup(activePopup)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full max-w-lg rounded-3xl bg-white dark:bg-bloom-dark border ${popupAccent.border} shadow-2xl overflow-hidden text-slate-900 dark:text-white`}
          >
            {/* Top Controls */}
            <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
              {popupRemainingSec !== null && popupRemainingSec > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-black/60 text-white text-[10px] font-mono font-bold backdrop-blur-sm">
                  Closes in {popupRemainingSec}s
                </span>
              )}
              <button
                type="button"
                onClick={() => handleDismissPopup(activePopup)}
                aria-label="Close popup"
                className="p-1.5 rounded-full bg-black/50 hover:bg-black/75 text-white transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            {/* Optional Image */}
            {activePopup.imageUrl && (
              <div className="w-full h-48 sm:h-56 bg-slate-100 dark:bg-black/40 overflow-hidden">
                <img
                  src={activePopup.imageUrl}
                  alt={activePopup.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8 space-y-4">
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${popupAccent.badge}`}>
                  <PopupIcon size={13} />
                  {activePopup.eventType || 'Special Offer'}
                </span>
              </div>

              <h3 className="text-2xl font-extrabold leading-tight">
                {activePopup.title}
              </h3>

              {activePopup.description && (
                <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed">
                  {activePopup.description}
                </p>
              )}

              {/* Countdown */}
              {popupCountdown && (
                <div className="grid grid-cols-4 gap-2 pt-1">
                  {[
                    { label: 'Days', val: popupCountdown.d },
                    { label: 'Hours', val: popupCountdown.h },
                    { label: 'Mins', val: popupCountdown.m },
                    { label: 'Secs', val: popupCountdown.s },
                  ].map((u) => (
                    <div
                      key={u.label}
                      className="py-2 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-center"
                    >
                      <div className="text-lg font-black font-mono">
                        {String(u.val).padStart(2, '0')}
                      </div>
                      <div className="text-[10px] uppercase font-bold text-slate-500 dark:text-gray-400">
                        {u.label}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Promo Code & CTA */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                {activePopup.discountCode && (
                  <button
                    type="button"
                    onClick={() => handleCopyCode(activePopup)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-dashed border-slate-300 dark:border-white/20 text-xs font-mono font-bold hover:border-bloom-primary transition-colors"
                  >
                    <span>CODE: {activePopup.discountCode}</span>
                    {copiedId === activePopup.id ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} className="opacity-70" />}
                  </button>
                )}

                {activePopup.btnText && (
                  <Link
                    to={activePopup.btnUrl || '/contact'}
                    onClick={() => handleDismissPopup(activePopup)}
                    className={`flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-lg hover:scale-[1.01] transition-all ${popupAccent.btn}`}
                  >
                    <span>{activePopup.btnText}</span>
                    <ArrowRight size={15} />
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SitePromoOverlay;
