import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { X, ArrowRight, Copy, Check, Gift, Tag, Sparkles, Clock, PartyPopper, Bell, MailOpen, Megaphone } from 'lucide-react';
import { getAllEvents, isEventCurrentlyActive } from '../../utils/eventStorage';

export const EVENT_TYPE_META = {
  offer: {
    label: 'Special Offer',
    icon: Sparkles,
    countdownLabel: 'Offer Ends In',
    defaultBtnText: 'Claim Offer',
  },
  discount: {
    label: 'Discount',
    icon: Tag,
    countdownLabel: 'Discount Ends In',
    defaultBtnText: 'Claim Discount',
  },
  celebration: {
    label: 'Celebration',
    icon: PartyPopper,
    countdownLabel: 'Celebration Ends In',
    defaultBtnText: 'Celebrate With Us',
  },
  holiday: {
    label: 'Holiday',
    icon: Gift,
    countdownLabel: 'Ends In',
    defaultBtnText: 'Learn More',
  },
  update: {
    label: 'Update',
    icon: Bell,
    countdownLabel: 'Notice Ends In',
    defaultBtnText: 'Read Update',
  },
  invitation: {
    label: 'Invitation',
    icon: MailOpen,
    countdownLabel: 'RSVP Closes In',
    defaultBtnText: 'RSVP Now',
  },
  event: {
    label: 'Announcement',
    icon: Megaphone,
    countdownLabel: 'Event Ends In',
    defaultBtnText: 'Learn More',
  },
};

export const ACCENT_MAP = {
  purple: {
    banner: 'bg-gradient-to-r from-indigo-600 via-bloom-primary to-blue-600 text-white',
    badge: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30',
    btn: 'bg-gradient-to-r from-indigo-600 via-bloom-primary to-blue-600 text-white shadow-indigo-500/30',
    rim: 'from-indigo-400/70 via-purple-500/60 to-cyan-400/70',
    glow: 'bg-indigo-500/25',
    headerMesh: 'from-indigo-600/30 via-purple-600/25 to-blue-500/20',
    medallion: 'from-indigo-500 to-blue-500 shadow-indigo-500/40',
    tile: 'border-indigo-500/20 bg-indigo-500/[0.06] dark:bg-indigo-500/[0.1]',
    sprinkles: ['#818CF8', '#C084FC', '#38BDF8', '#FDE047', '#F472B6'],
  },
  emerald: {
    banner: 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white',
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30',
    btn: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-emerald-500/30',
    rim: 'from-emerald-400/70 via-teal-400/60 to-cyan-400/70',
    glow: 'bg-emerald-500/25',
    headerMesh: 'from-emerald-600/30 via-teal-500/25 to-cyan-500/20',
    medallion: 'from-emerald-500 to-teal-500 shadow-emerald-500/40',
    tile: 'border-emerald-500/20 bg-emerald-500/[0.06] dark:bg-emerald-500/[0.1]',
    sprinkles: ['#34D399', '#2DD4BF', '#38BDF8', '#FDE047', '#A7F3D0'],
  },
  amber: {
    banner: 'bg-gradient-to-r from-amber-600 via-orange-500 to-rose-500 text-white',
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30',
    btn: 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-amber-500/30',
    rim: 'from-amber-300/80 via-orange-400/60 to-rose-400/70',
    glow: 'bg-amber-500/25',
    headerMesh: 'from-amber-500/30 via-orange-500/25 to-rose-500/20',
    medallion: 'from-amber-500 to-orange-500 shadow-amber-500/40',
    tile: 'border-amber-500/20 bg-amber-500/[0.06] dark:bg-amber-500/[0.1]',
    sprinkles: ['#FBBF24', '#FB923C', '#F43F5E', '#FEF08A', '#FDE047'],
  },
  rose: {
    banner: 'bg-gradient-to-r from-rose-600 via-pink-600 to-purple-600 text-white',
    badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30',
    btn: 'bg-gradient-to-r from-rose-500 via-pink-500 to-purple-600 text-white shadow-rose-500/30',
    rim: 'from-rose-400/75 via-pink-500/60 to-purple-400/70',
    glow: 'bg-rose-500/25',
    headerMesh: 'from-rose-600/30 via-pink-500/25 to-purple-500/20',
    medallion: 'from-rose-500 to-pink-500 shadow-rose-500/40',
    tile: 'border-rose-500/20 bg-rose-500/[0.06] dark:bg-rose-500/[0.1]',
    sprinkles: ['#FB7185', '#F472B6', '#C084FC', '#FDE047', '#FBCFE8'],
  },
};

const SPRINKLE_PARTICLES = [
  { x: '8%', y: '12%', size: 7, shape: 'dot', delay: 0, dur: 3.4, rot: 0 },
  { x: '18%', y: '6%', size: 10, shape: 'pill', delay: 0.4, dur: 4.1, rot: 28 },
  { x: '30%', y: '14%', size: 13, shape: 'star', delay: 0.8, dur: 3.6, rot: 12 },
  { x: '48%', y: '5%', size: 6, shape: 'dot', delay: 0.2, dur: 3.9, rot: 0 },
  { x: '66%', y: '10%', size: 11, shape: 'pill', delay: 0.6, dur: 4.3, rot: -34 },
  { x: '82%', y: '7%', size: 14, shape: 'star', delay: 1.0, dur: 3.5, rot: -15 },
  { x: '91%', y: '18%', size: 7, shape: 'dot', delay: 0.3, dur: 4.0, rot: 0 },
  { x: '12%', y: '82%', size: 11, shape: 'star', delay: 0.5, dur: 3.8, rot: 20 },
  { x: '88%', y: '78%', size: 10, shape: 'pill', delay: 0.9, dur: 4.2, rot: 42 },
  { x: '74%', y: '88%', size: 6, shape: 'dot', delay: 0.7, dur: 3.7, rot: 0 },
  { x: '24%', y: '90%', size: 8, shape: 'pill', delay: 1.1, dur: 4.4, rot: -22 },
];

export const formatCountdown = (endDate, nowMs) => {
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

export const PromoBanner = ({
  event,
  nowMs,
  copied,
  onCopyCode,
  onClose,
  isPreview = false,
}) => {
  if (!event) return null;
  const accent = ACCENT_MAP[event.accentColor] || ACCENT_MAP.purple;
  const countdown = event.showCountdown !== false ? formatCountdown(event.endDate, nowMs) : null;

  const typeMeta = EVENT_TYPE_META[event.eventType] || EVENT_TYPE_META.offer;

  return (
    <div className={`relative z-[60] w-full ${accent.banner} px-4 py-2.5 shadow-md`}>
      <div className="container mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
        <div className="flex items-center gap-2.5 flex-wrap flex-1 min-w-0">
          <span className="px-2 py-0.5 rounded-full bg-white/20 text-white font-extrabold text-[10px] uppercase tracking-wider shrink-0">
            {typeMeta.label}
          </span>
          <span className="font-bold truncate">{event.title || 'Untitled Banner'}</span>
          {event.description && (
            <span className="hidden md:inline text-white/90 truncate max-w-md">
              — {event.description}
            </span>
          )}
          {event.discountCode && (
            <button
              type="button"
              onClick={onCopyCode}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/25 hover:bg-black/35 font-mono text-[11px] font-bold"
            >
              <span>{event.discountCode}</span>
              {copied ? <Check size={12} /> : <Copy size={11} />}
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {countdown && (
            <span className="hidden sm:inline-flex items-center gap-1 font-mono text-xs bg-black/20 px-2.5 py-1 rounded-lg">
              <Clock size={12} />
              {countdown.d}d {String(countdown.h).padStart(2, '0')}h:{String(countdown.m).padStart(2, '0')}m:{String(countdown.s).padStart(2, '0')}s
            </span>
          )}
          {event.btnText && (
            isPreview ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white text-slate-900 font-bold text-xs cursor-default">
                <span>{event.btnText}</span>
                <ArrowRight size={12} />
              </span>
            ) : (
              <Link
                to={event.btnUrl || '/contact'}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white text-slate-900 font-bold text-xs hover:bg-white/90 transition-colors"
              >
                <span>{event.btnText}</span>
                <ArrowRight size={12} />
              </Link>
            )
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close announcement"
              className="p-1 rounded-lg hover:bg-white/20 transition-colors"
            >
              <X size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const SprinkleLayer = ({ colors }) => (
  <div className="pointer-events-none absolute inset-0 overflow-hidden z-[1]">
    {SPRINKLE_PARTICLES.map((p, idx) => {
      const color = colors[idx % colors.length];
      return (
        <motion.span
          key={idx}
          style={{ left: p.x, top: p.y }}
          initial={{ opacity: 0, scale: 0.4, rotate: p.rot }}
          animate={{
            opacity: [0.35, 0.95, 0.35],
            y: [0, -8, 0],
            scale: [0.85, 1.15, 0.85],
            rotate: [p.rot, p.rot + 14, p.rot],
          }}
          transition={{
            duration: p.dur,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute"
        >
          {p.shape === 'star' ? (
            <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill={color}>
              <path d="M12 1L14.6 9.4L23 12L14.6 14.6L12 23L9.4 14.6L1 12L9.4 9.4L12 1Z" />
            </svg>
          ) : p.shape === 'pill' ? (
            <span
              style={{
                backgroundColor: color,
                width: p.size,
                height: Math.max(3, Math.round(p.size * 0.38)),
              }}
              className="block rounded-full opacity-85"
            />
          ) : (
            <span
              style={{ backgroundColor: color, width: p.size, height: p.size }}
              className="block rounded-full opacity-85"
            />
          )}
        </motion.span>
      );
    })}
  </div>
);

export const PromoPopup = ({
  event,
  remainingSec,
  nowMs,
  copied,
  onCopyCode,
  onClose,
  isPreview = false,
}) => {
  if (!event) return null;
  const accent = ACCENT_MAP[event.accentColor] || ACCENT_MAP.purple;
  const countdown = event.showCountdown !== false ? formatCountdown(event.endDate, nowMs) : null;
  const typeMeta = EVENT_TYPE_META[event.eventType] || EVENT_TYPE_META.offer;
  const PopupIcon = typeMeta.icon;
  const typeLabel = typeMeta.label || event.eventType || 'Announcement';
  const countdownTitle = (event.countdownLabel && event.countdownLabel.trim()) || typeMeta.countdownLabel;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[490px]"
      >
        {/* Ambient Outer Glow */}
        <div
          className={`pointer-events-none absolute -inset-3 rounded-[36px] ${accent.glow} blur-2xl opacity-75`}
        />

        {/* Luminous 1px Gradient Rim */}
        <div className={`relative rounded-[28px] p-[1.5px] bg-gradient-to-br ${accent.rim} shadow-2xl`}>
          <div className="relative rounded-[26.5px] bg-white/95 dark:bg-[#0e0b22]/95 backdrop-blur-2xl overflow-hidden text-slate-900 dark:text-white">
            {/* Floating Sprinkles & Sparkles */}
            <SprinkleLayer colors={accent.sprinkles} />

            {/* Top Controls */}
            <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-2">
              {isPreview && (
                <span className="px-2.5 py-1 rounded-full bg-indigo-600/90 text-white text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border border-white/20 shadow-sm">
                  Preview
                </span>
              )}
              {remainingSec !== null && remainingSec > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/55 text-white text-[10px] font-mono font-semibold backdrop-blur-md border border-white/10">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {remainingSec}s
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close popup"
                className="w-8 h-8 rounded-full flex items-center justify-center bg-black/45 hover:bg-black/70 text-white/90 hover:text-white backdrop-blur-md border border-white/15 transition-all hover:scale-105"
              >
                <X size={15} />
              </button>
            </div>

            {/* Hero Visual: Uploaded Image OR Luxury Ambient Header */}
            {event.imageUrl ? (
              <div className="relative w-full h-48 sm:h-56 bg-slate-900 overflow-hidden">
                <img
                  src={event.imageUrl}
                  alt={event.title || 'Event banner'}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-white dark:from-[#0e0b22] via-transparent to-black/25" />
              </div>
            ) : (
              <div className={`relative h-28 bg-gradient-to-br ${accent.headerMesh} overflow-hidden flex items-end px-6 sm:px-8 pb-4`}>
                <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-2xl pointer-events-none" />
                <div className="relative z-10 flex items-center gap-3.5">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${accent.medallion} flex items-center justify-center text-white shadow-lg ring-1 ring-white/25`}>
                    <PopupIcon size={22} />
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest backdrop-blur-md ${accent.badge}`}>
                    {typeLabel}
                  </span>
                </div>
              </div>
            )}

            {/* Main Content */}
            <div className={`relative z-10 px-6 sm:px-8 pb-7 ${event.imageUrl ? 'pt-2' : 'pt-4'} space-y-4`}>
              {event.imageUrl && (
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest ${accent.badge}`}>
                    <PopupIcon size={12} />
                    {typeLabel}
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <h3 className="font-heading text-2xl sm:text-[26px] font-extrabold tracking-tight leading-[1.18] text-slate-900 dark:text-white">
                  {event.title || 'Untitled Popup'}
                </h3>

                {event.description && (
                  <p className="text-sm sm:text-[15px] text-slate-600 dark:text-slate-300/90 leading-relaxed">
                    {event.description}
                  </p>
                )}
              </div>

              {/* Countdown */}
              {countdown && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-400">
                    <Clock size={11} />
                    <span>{countdownTitle}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { label: 'Days', val: countdown.d },
                      { label: 'Hours', val: countdown.h },
                      { label: 'Mins', val: countdown.m },
                      { label: 'Secs', val: countdown.s },
                    ].map((u) => (
                      <div
                        key={u.label}
                        className={`py-2.5 rounded-2xl border ${accent.tile} backdrop-blur-sm text-center`}
                      >
                        <div className="text-xl font-black font-mono tabular-nums leading-none">
                          {String(u.val).padStart(2, '0')}
                        </div>
                        <div className="text-[9px] uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400 mt-1">
                          {u.label}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Promo Code & Shimmer CTA */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {event.discountCode && (
                  <button
                    type="button"
                    onClick={onCopyCode}
                    className="inline-flex items-center justify-between sm:justify-center gap-2.5 px-4 py-3 rounded-2xl bg-slate-100/90 dark:bg-white/[0.06] border border-dashed border-slate-300 dark:border-white/25 text-xs font-mono font-bold hover:border-indigo-400 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400 font-sans">Code</span>
                      <span className="tracking-wider">{event.discountCode}</span>
                    </span>
                    {copied ? (
                      <Check size={14} className="text-emerald-500 shrink-0" />
                    ) : (
                      <Copy size={14} className="opacity-65 shrink-0" />
                    )}
                  </button>
                )}

                {event.btnText && (
                  isPreview ? (
                    <button
                      type="button"
                      onClick={onClose}
                      className={`group relative overflow-hidden flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-sm shadow-lg hover:-translate-y-0.5 transition-all ${accent.btn}`}
                    >
                      <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                      <span className="relative">{event.btnText}</span>
                      <ArrowRight size={16} className="relative transition-transform group-hover:translate-x-0.5" />
                    </button>
                  ) : (
                    <Link
                      to={event.btnUrl || '/contact'}
                      onClick={onClose}
                      className={`group relative overflow-hidden flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl font-bold text-sm shadow-lg hover:-translate-y-0.5 transition-all ${accent.btn}`}
                    >
                      <span className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
                      <span className="relative">{event.btnText}</span>
                      <ArrowRight size={16} className="relative transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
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
    const load = async (resetDismissed = false) => {
      try {
        const list = await getAllEvents();
        setEvents(list);
        if (resetDismissed) {
          setDismissedIds(new Set());
        }
      } catch {}
    };
    load(false);

    const handleEventsUpdated = () => load(true);
    const handleStorage = (e) => {
      if (e.key === 'om_cms_site_events') {
        load(true);
      }
    };

    window.addEventListener('om-events-updated', handleEventsUpdated);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('om-events-updated', handleEventsUpdated);
      window.removeEventListener('storage', handleStorage);
    };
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

  return (
    <>
      <PromoBanner
        event={activeBanner}
        nowMs={nowMs}
        copied={copiedId === activeBanner?.id}
        onCopyCode={() => handleCopyCode(activeBanner)}
        onClose={() => handleDismissBanner(activeBanner)}
      />

      {activePopup &&
        typeof document !== 'undefined' &&
        createPortal(
          <PromoPopup
            event={activePopup}
            remainingSec={popupRemainingSec}
            nowMs={nowMs}
            copied={copiedId === activePopup.id}
            onCopyCode={() => handleCopyCode(activePopup)}
            onClose={() => handleDismissPopup(activePopup)}
          />,
          document.body
        )}
    </>
  );
};

export default SitePromoOverlay;
