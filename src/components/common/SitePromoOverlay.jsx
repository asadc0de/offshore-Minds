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
  const totalSec = Number(event.secondsToStay) || 0;
  const progressPct =
    remainingSec !== null && totalSec > 0
      ? Math.max(0, Math.min(100, (remainingSec / totalSec) * 100))
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 340, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[460px]"
      >
        {/* Subtle Ambient Glow */}
        <div
          className={`pointer-events-none absolute -inset-2 rounded-[28px] ${accent.glow} blur-2xl opacity-45`}
        />

        {/* Editorial Glass Card */}
        <div className="relative rounded-3xl bg-white dark:bg-[#11121d] border border-slate-200/90 dark:border-white/10 shadow-2xl overflow-hidden text-slate-900 dark:text-white">
          {/* Top Accent Hairline */}
          <div className={`h-1 w-full bg-gradient-to-r ${accent.rim}`} />

          {/* Optional Uploaded Visual (Clean Inset Frame) */}
          {event.imageUrl && (
            <div className="px-5 pt-5">
              <div className="relative w-full h-44 sm:h-48 rounded-2xl overflow-hidden bg-slate-900 border border-slate-200/70 dark:border-white/10">
                <img
                  src={event.imageUrl}
                  alt={event.title || 'Event banner'}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}

          {/* Header Row: Category Pill + Close */}
          <div className="flex items-center justify-between gap-3 px-6 sm:px-7 pt-5 pb-1">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${accent.badge}`}>
                <PopupIcon size={12} />
                {typeLabel}
              </span>
              {isPreview && (
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 text-[10px] font-semibold uppercase tracking-wider">
                  Preview
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close popup"
              className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              <X size={16} />
            </button>
          </div>

          {/* Main Editorial Content */}
          <div className="px-6 sm:px-7 pt-3 pb-6 space-y-4">
            <div className="space-y-2">
              <h3 className="font-heading text-2xl font-extrabold tracking-tight leading-snug text-slate-900 dark:text-white">
                {event.title || 'Untitled Announcement'}
              </h3>

              {event.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300/85 leading-relaxed">
                  {event.description}
                </p>
              )}
            </div>

            {/* Sleek Inline Countdown + Promo Code Strip */}
            {(countdown || event.discountCode) && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {countdown && (
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/10 text-xs">
                    <Clock size={12} className="text-slate-400 shrink-0" />
                    <span className="text-slate-500 dark:text-slate-400 font-medium">
                      {countdownTitle}:
                    </span>
                    <span className="font-mono font-bold tabular-nums text-slate-800 dark:text-white">
                      {countdown.d > 0 ? `${countdown.d}d ` : ''}
                      {String(countdown.h).padStart(2, '0')}h : {String(countdown.m).padStart(2, '0')}m : {String(countdown.s).padStart(2, '0')}s
                    </span>
                  </div>
                )}

                {event.discountCode && (
                  <button
                    type="button"
                    onClick={onCopyCode}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.05] border border-dashed border-slate-300 dark:border-white/20 text-xs font-mono font-bold hover:border-indigo-400 transition-colors"
                  >
                    <span className="text-[10px] uppercase tracking-wider text-slate-400 font-sans">Code</span>
                    <span className="tracking-wider">{event.discountCode}</span>
                    {copied ? (
                      <Check size={13} className="text-emerald-500 shrink-0" />
                    ) : (
                      <Copy size={13} className="opacity-60 shrink-0" />
                    )}
                  </button>
                )}
              </div>
            )}

            {/* Action Row */}
            <div className="pt-2 flex items-center gap-3">
              {event.btnText && (
                isPreview ? (
                  <button
                    type="button"
                    onClick={onClose}
                    className={`group flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm shadow-md hover:opacity-95 transition-all ${accent.btn}`}
                  >
                    <span>{event.btnText}</span>
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </button>
                ) : (
                  <Link
                    to={event.btnUrl || '/contact'}
                    onClick={onClose}
                    className={`group flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm shadow-md hover:opacity-95 transition-all ${accent.btn}`}
                  >
                    <span>{event.btnText}</span>
                    <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                )
              )}

              <button
                type="button"
                onClick={onClose}
                className={`${event.btnText ? 'px-4 py-3' : 'w-full py-3'} rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors`}
              >
                Dismiss
              </button>
            </div>
          </div>

          {/* Subtle Auto-Dismiss Progress Hairline (replaces noisy timer badge) */}
          {remainingSec !== null && totalSec > 0 && (
            <div className="h-[2px] w-full bg-slate-100 dark:bg-white/5">
              <div
                className={`h-full bg-gradient-to-r ${accent.rim} transition-all duration-1000 ease-linear`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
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
