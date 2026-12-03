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
, {event.description}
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

// ── Safe SVG Sanitizer & Renderer ──────────────────────────────────────────────
export const sanitizeSvg = (rawSvg) => {
  if (!rawSvg || typeof rawSvg !== 'string') return '';
  const trimmed = rawSvg.trim();
  const svgMatch = trimmed.match(/<svg[\s\S]*<\/svg>/i);
  if (!svgMatch) return '';
  return svgMatch[0]
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, '');
};

export const CustomSvgIllustration = ({ svg, className = 'w-24 h-24' }) => {
  const cleanSvg = useMemo(() => sanitizeSvg(svg), [svg]);
  if (!cleanSvg) return null;
  return (
    <div
      className={`flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-full [&>svg]:max-h-full [&>svg]:drop-shadow-xl ${className}`}
      dangerouslySetInnerHTML={{ __html: cleanSvg }}
    />
  );
};

// ── Custom Vector Illustrations for Distinct Popup Themes ──────────────────────
const GiftBoxSvg = () => (
  <div className="relative flex items-center justify-center">
    {/* Confetti Burst */}
    <svg className="absolute -inset-x-10 -top-4 w-44 h-28 pointer-events-none" viewBox="0 0 180 110" fill="none">
      <path d="M18 42 L26 32 L34 40 L42 30" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M140 28 L148 38 L156 26 L164 36" stroke="#F43F5E" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M138 72 L148 64 L156 76" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="28" cy="70" r="4.5" stroke="#F59E0B" strokeWidth="2.5" />
      <circle cx="155" cy="54" r="3" fill="#FBBF24" />
      <circle cx="48" cy="18" r="3" fill="#FB7185" />
      <circle cx="128" cy="16" r="3.5" fill="#FBBF24" />
      <path d="M36 56 Q30 62 34 68" stroke="#F43F5E" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M134 46 Q142 42 146 50" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
    {/* 3D Isometric Gift Box */}
    <svg className="w-24 h-24 drop-shadow-xl relative z-10" viewBox="0 0 100 100" fill="none">
      {/* Left face */}
      <polygon points="18,44 50,58 50,90 18,74" fill="#DC2626" />
      {/* Right face */}
      <polygon points="82,44 50,58 50,90 82,74" fill="#EF4444" />
      {/* Vertical ribbons on faces */}
      <polygon points="31,50 38,53 38,84 31,81" fill="#FACC15" />
      <polygon points="62,53 69,50 69,81 62,84" fill="#FDE047" />
      {/* Lid */}
      <polygon points="14,36 50,22 86,36 50,50" fill="#F87171" />
      <polygon points="14,36 50,50 50,58 14,44" fill="#B91C1C" />
      <polygon points="86,36 50,50 50,58 86,44" fill="#DC2626" />
      {/* Lid ribbons */}
      <polygon points="29,30 37,27 69,41 61,44" fill="#FDE047" />
      <polygon points="63,27 71,30 39,44 31,41" fill="#FACC15" />
      {/* Bow loops */}
      <path d="M50 32 C36 16, 22 24, 34 34 C40 38, 48 35, 50 32 Z" fill="#FDE047" stroke="#EAB308" strokeWidth="1.5" />
      <path d="M50 32 C64 16, 78 24, 66 34 C60 38, 52 35, 50 32 Z" fill="#FACC15" stroke="#EAB308" strokeWidth="1.5" />
      <circle cx="50" cy="32" r="4.5" fill="#EAB308" />
    </svg>
  </div>
);

const CelebrationBurstSvg = () => (
  <svg className="w-20 h-20 drop-shadow-lg" viewBox="0 0 96 96" fill="none">
    <circle cx="48" cy="48" r="40" fill="url(#celGrad)" fillOpacity="0.16" />
    <path d="M26 70 L42 32 L64 54 L26 70 Z" fill="#F59E0B" />
    <path d="M26 70 L36 46 L50 60 L26 70 Z" fill="#D97706" />
    <path d="M48 24 C50 18, 56 16, 58 22" stroke="#EC4899" strokeWidth="3" strokeLinecap="round" />
    <path d="M62 34 C68 30, 74 34, 70 40" stroke="#6366F1" strokeWidth="3" strokeLinecap="round" />
    <path d="M66 50 L76 48" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
    <circle cx="42" cy="18" r="3" fill="#FBBF24" />
    <circle cx="72" cy="24" r="3" fill="#EC4899" />
    <circle cx="78" cy="60" r="2.5" fill="#38BDF8" />
    <defs>
      <linearGradient id="celGrad" x1="8" y1="8" x2="88" y2="88">
        <stop stopColor="#F59E0B" />
        <stop offset="1" stopColor="#EC4899" />
      </linearGradient>
    </defs>
  </svg>
);

const InvitationEnvelopeSvg = () => (
  <svg className="w-20 h-20 drop-shadow-lg" viewBox="0 0 96 96" fill="none">
    <rect x="14" y="26" width="68" height="46" rx="8" fill="#1E293B" stroke="#FBBF24" strokeWidth="2" />
    <path d="M16 28 L48 52 L80 28" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="48" cy="52" r="10" fill="#E11D48" stroke="#FDE047" strokeWidth="1.5" />
    <path d="M48 47 L49.6 50.4 L53.4 51 L50.6 53.6 L51.3 57.3 L48 55.5 L44.7 57.3 L45.4 53.6 L42.6 51 L46.4 50.4 Z" fill="#FDE047" />
  </svg>
);

const HolidayCrestSvg = () => (
  <div className="relative flex items-center justify-center">
    {/* Festive Confetti & Sprinkles */}
    <svg className="absolute -inset-x-12 -top-4 w-48 h-28 pointer-events-none" viewBox="0 0 192 112" fill="none">
      <path d="M18 44 L26 34 L34 42 L42 32" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M150 30 L158 40 L166 28 L174 38" stroke="#EC4899" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M148 74 L158 66 L166 78" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="30" cy="74" r="4.5" stroke="#F59E0B" strokeWidth="2.5" />
      <circle cx="164" cy="56" r="3.5" fill="#FBBF24" />
      <circle cx="52" cy="18" r="3" fill="#EC4899" />
      <circle cx="138" cy="16" r="3.5" fill="#38BDF8" />
      <path d="M40 58 Q34 64 38 70" stroke="#F43F5E" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M142 46 Q150 42 154 50" stroke="#FBBF24" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
    {/* Festive Holiday Star-Badge & Ribbon */}
    <svg className="w-24 h-24 drop-shadow-xl relative z-10" viewBox="0 0 100 100" fill="none">
      {/* Ribbon tails */}
      <polygon points="34,64 26,92 39,84 46,92 50,66" fill="#E11D48" />
      <polygon points="66,64 74,92 61,84 54,92 50,66" fill="#BE123C" />
      {/* Scalloped Gold Seal */}
      <circle cx="50" cy="46" r="28" fill="url(#holGold)" stroke="#FEF08A" strokeWidth="2.5" />
      <circle cx="50" cy="46" r="21" fill="#B45309" fillOpacity="0.22" stroke="#FDE047" strokeWidth="1.5" strokeDasharray="3 3" />
      {/* Center Star */}
      <path d="M50 30 L54.6 40.2 L65.8 41.5 L57.4 49.1 L59.7 60.1 L50 54.6 L40.3 60.1 L42.6 49.1 L34.2 41.5 L45.4 40.2 Z" fill="#FFFBEB" />
      <defs>
        <linearGradient id="holGold" x1="22" y1="18" x2="78" y2="74" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="0.5" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);

const AnnouncementMegaphoneSvg = () => (
  <div className="relative flex items-center justify-center">
    {/* Dynamic Sprinkles & Sound Sparkles */}
    <svg className="absolute -inset-x-12 -top-4 w-48 h-28 pointer-events-none" viewBox="0 0 192 112" fill="none">
      <path d="M20 40 L28 30 L36 38 L44 28" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M148 26 L156 36 L164 24 L172 34" stroke="#A855F7" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M148 72 L158 64 L166 76" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="30" cy="70" r="4.5" stroke="#818CF8" strokeWidth="2.5" />
      <circle cx="164" cy="54" r="3.5" fill="#38BDF8" />
      <circle cx="52" cy="18" r="3" fill="#FBBF24" />
      <circle cx="136" cy="16" r="3.5" fill="#F472B6" />
      <path d="M126 42 Q134 48 126 56" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
      <path d="M134 36 Q146 48 134 62" stroke="#818CF8" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
    {/* 3D Stylized Megaphone */}
    <svg className="w-24 h-24 drop-shadow-xl relative z-10" viewBox="0 0 100 100" fill="none">
      {/* Handle */}
      <rect x="30" y="56" width="10" height="22" rx="4" transform="rotate(-14 30 56)" fill="#4F46E5" />
      {/* Body */}
      <path d="M24 44 L66 26 C69 24.5 72 27 72 30.5 V65.5 C72 69 69 71.5 66 70 L24 54 C20 52.5 20 45.5 24 44 Z" fill="url(#megaBody)" />
      {/* Rim */}
      <ellipse cx="72" cy="48" rx="6" ry="22" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="2" />
      {/* Accent stripe */}
      <path d="M26 43.5 L38 38.5 V59.5 L26 54.5 Z" fill="#FBBF24" />
      <defs>
        <linearGradient id="megaBody" x1="22" y1="30" x2="72" y2="66" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366F1" />
          <stop offset="1" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
    </svg>
  </div>
);

// ── Shared Sub-Components for Popups ───────────────────────────────────────────
const PopupCTA = ({ event, isPreview, onClose, className = '' }) => {
  if (!event.btnText) return null;
  if (isPreview) {
    return (
      <button type="button" onClick={onClose} className={className}>
        <span>{event.btnText}</span>
        <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
      </button>
    );
  }
  return (
    <Link to={event.btnUrl || '/contact'} onClick={onClose} className={className}>
      <span>{event.btnText}</span>
      <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
};

const InlineCountdown = ({ countdown, label, darkChip = false }) => {
  if (!countdown) return null;
  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs border ${
        darkChip
          ? 'bg-white/10 border-white/15 text-white'
          : 'bg-slate-100/90 dark:bg-white/[0.06] border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200'
      }`}
    >
      <Clock size={12} className="opacity-70 shrink-0" />
      <span className="opacity-75 font-medium">{label}:</span>
      <span className="font-mono font-bold tabular-nums">
        {countdown.d > 0 ? `${countdown.d}d ` : ''}
        {String(countdown.h).padStart(2, '0')}h : {String(countdown.m).padStart(2, '0')}m : {String(countdown.s).padStart(2, '0')}s
      </span>
    </div>
  );
};

const CodeChip = ({ code, copied, onCopyCode, className = '' }) => {
  if (!code) return null;
  return (
    <button
      type="button"
      onClick={onCopyCode}
      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-dashed text-xs font-mono font-bold transition-colors ${className}`}
    >
      <span className="text-[10px] uppercase tracking-wider opacity-60 font-sans">Code</span>
      <span className="tracking-wider">{code}</span>
      {copied ? <Check size={13} className="text-emerald-500 shrink-0" /> : <Copy size={13} className="opacity-65 shrink-0" />}
    </button>
  );
};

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
  const type = event.eventType || 'offer';
  const typeMeta = EVENT_TYPE_META[type] || EVENT_TYPE_META.offer;
  const PopupIcon = typeMeta.icon;
  const countdownTitle = (event.countdownLabel && event.countdownLabel.trim()) || typeMeta.countdownLabel;
  const totalSec = Number(event.secondsToStay) || 0;
  const progressPct =
    remainingSec !== null && totalSec > 0
      ? Math.max(0, Math.min(100, (remainingSec / totalSec) * 100))
      : 0;

  const autoBar = remainingSec !== null && totalSec > 0 && (
    <div className="h-[2.5px] w-full bg-slate-200/50 dark:bg-white/5 overflow-hidden">
      <div
        className={`h-full bg-gradient-to-r ${accent.rim} transition-all duration-1000 ease-linear`}
        style={{ width: `${progressPct}%` }}
      />
    </div>
  );

  // ── 1. SPECIAL OFFER: Floating 3D Gift Box + Crisp White/Clean Centered Card (Reference Inspired)
  if (type === 'offer') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-[110] flex items-center justify-center bg-[#181538]/80 backdrop-blur-md p-4 pt-16"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 330, damping: 25 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[390px]"
        >
          {/* Floating Gift Box (or Custom SVG) Bursting Above Card */}
          <div className="relative z-20 flex justify-center -mb-10 pointer-events-none">
            {sanitizeSvg(event.customSvg) ? (
              <CustomSvgIllustration svg={event.customSvg} className="w-24 h-24" />
            ) : (
              <GiftBoxSvg />
            )}
          </div>

          <div className="relative rounded-[28px] bg-white dark:bg-[#141526] text-slate-900 dark:text-white shadow-2xl border border-slate-100 dark:border-white/10 overflow-hidden">
            {/* Close & Preview */}
            <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
              {isPreview && (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-500 text-[10px] font-bold uppercase tracking-wider">
                  Preview
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close popup"
                className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <X size={15} />
              </button>
            </div>

            {event.imageUrl && (
              <div className="px-5 pt-12">
                <img src={event.imageUrl} alt={event.title} className="w-full h-36 object-cover rounded-2xl" />
              </div>
            )}

            <div className={`px-7 ${event.imageUrl ? 'pt-4' : 'pt-12'} pb-7 text-center space-y-4`}>
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.2em] text-rose-500">
                Special Offer
              </span>

              <h3 className="font-heading text-2xl sm:text-3xl font-black tracking-tight leading-tight text-slate-900 dark:text-white">
                {event.title || 'Special Offer'}
              </h3>

              {event.description && (
                <p className="text-sm text-slate-500 dark:text-slate-300 leading-relaxed">
                  {event.description}
                </p>
              )}

              {countdown && (
                <div className="flex justify-center">
                  <InlineCountdown countdown={countdown} label={countdownTitle} />
                </div>
              )}

              {event.discountCode && (
                <div className="flex justify-center">
                  <CodeChip
                    code={event.discountCode}
                    copied={copied}
                    onCopyCode={onCopyCode}
                    className="bg-slate-100 dark:bg-white/5 border-slate-300 dark:border-white/20 text-slate-800 dark:text-white hover:border-rose-400"
                  />
                </div>
              )}

              <div className="pt-1 space-y-3">
                <PopupCTA
                  event={event}
                  isPreview={isPreview}
                  onClose={onClose}
                  className="group w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-rose-500 to-orange-500 text-white font-extrabold text-sm uppercase tracking-wider shadow-lg shadow-rose-500/30 hover:opacity-95 transition-all"
                />

                <div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-slate-700 dark:hover:text-white underline underline-offset-4 transition-colors"
                  >
                    No, Thanks
                  </button>
                </div>
              </div>
            </div>
            {autoBar}
          </div>
        </motion.div>
      </motion.div>
    );
  }

  // ── 2. DISCOUNT: Perforated Coupon Ticket Stub Design
  if (type === 'discount') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 330, damping: 26 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[430px]"
        >
          <div className="relative rounded-3xl bg-white dark:bg-[#131424] text-slate-900 dark:text-white shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
            {/* Top Ticket Header */}
            <div className={`relative px-7 pt-6 pb-5 bg-gradient-to-br ${accent.banner} text-white`}>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[11px] font-extrabold uppercase tracking-widest">
                  <Tag size={12} /> Exclusive Discount
                </span>
                <div className="flex items-center gap-1.5">
                  {isPreview && <span className="px-2 py-0.5 rounded-full bg-black/25 text-[10px] font-bold uppercase">Preview</span>}
                  <button type="button" onClick={onClose} aria-label="Close popup" className="w-7 h-7 rounded-full flex items-center justify-center bg-black/20 hover:bg-black/40 transition-colors">
                    <X size={15} />
                  </button>
                </div>
              </div>
              <h3 className="font-heading text-2xl sm:text-[26px] font-black tracking-tight mt-4 leading-tight">
                {event.title || 'Limited Time Discount'}
              </h3>
            </div>

            {/* Perforated Ticket Divider with Side Notches */}
            <div className="relative flex items-center justify-between px-4 -my-3 z-10">
              <div className="w-6 h-6 -ml-7 rounded-full bg-slate-950/75" />
              <div className="flex-1 border-t-2 border-dashed border-slate-200 dark:border-white/15 mx-2" />
              <div className="w-6 h-6 -mr-7 rounded-full bg-slate-950/75" />
            </div>

            {/* Bottom Ticket Body */}
            <div className="px-7 pt-6 pb-6 space-y-4">
              {sanitizeSvg(event.customSvg) && (
                <div className="flex justify-center">
                  <CustomSvgIllustration svg={event.customSvg} className="w-20 h-20" />
                </div>
              )}

              {event.imageUrl && (
                <img src={event.imageUrl} alt={event.title} className="w-full h-36 object-cover rounded-2xl" />
              )}

              {event.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {event.description}
                </p>
              )}

              {event.discountCode && (
                <button
                  type="button"
                  onClick={onCopyCode}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-slate-50 dark:bg-white/[0.05] border-2 border-dashed border-slate-300 dark:border-white/20 hover:border-bloom-primary transition-colors"
                >
                  <div className="text-left">
                    <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">Tap to Copy Code</span>
                    <span className="font-mono text-base font-black tracking-widest text-slate-900 dark:text-white">{event.discountCode}</span>
                  </div>
                  <span className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold flex items-center gap-1.5">
                    {copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
                  </span>
                </button>
              )}

              {countdown && <InlineCountdown countdown={countdown} label={countdownTitle} />}

              <div className="flex items-center gap-3 pt-1">
                <PopupCTA
                  event={event}
                  isPreview={isPreview}
                  onClose={onClose}
                  className={`group flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm shadow-lg ${accent.btn}`}
                />
                <button type="button" onClick={onClose} className="px-4 py-3 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white">
                  Dismiss
                </button>
              </div>
            </div>
            {autoBar}
          </div>
        </motion.div>
      </motion.div>
    );
  }

  // ── 3. CELEBRATION: Festive Confetti Burst + Radiant Spotlight Card
  if (type === 'celebration') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[440px]"
        >
          <div className="pointer-events-none absolute -inset-3 rounded-[36px] bg-gradient-to-r from-amber-500/30 via-pink-500/25 to-purple-500/30 blur-2xl" />
          <div className="relative rounded-[28px] bg-gradient-to-b from-[#1e1638] to-[#0f1021] text-white border border-amber-400/30 shadow-2xl overflow-hidden">
            <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
              {isPreview && <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold uppercase">Preview</span>}
              <button type="button" onClick={onClose} aria-label="Close popup" className="w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors">
                <X size={15} />
              </button>
            </div>

            {event.imageUrl ? (
              <div className="relative h-48 overflow-hidden">
                <img src={event.imageUrl} alt={event.title} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1e1638] via-transparent to-black/30" />
                {sanitizeSvg(event.customSvg) && (
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10">
                    <CustomSvgIllustration svg={event.customSvg} className="w-16 h-16" />
                  </div>
                )}
              </div>
            ) : (
              <div className="pt-8 pb-2 flex justify-center">
                {sanitizeSvg(event.customSvg) ? (
                  <CustomSvgIllustration svg={event.customSvg} className="w-20 h-20" />
                ) : (
                  <CelebrationBurstSvg />
                )}
              </div>
            )}

            <div className="px-7 pb-7 pt-2 text-center space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-extrabold uppercase tracking-widest">
                <PartyPopper size={12} /> Celebration
              </span>

              <h3 className="font-heading text-2xl sm:text-3xl font-black tracking-tight bg-gradient-to-r from-amber-200 via-white to-pink-200 bg-clip-text text-transparent leading-tight">
                {event.title || 'Let’s Celebrate!'}
              </h3>

              {event.description && (
                <p className="text-sm text-slate-300 leading-relaxed">
                  {event.description}
                </p>
              )}

              {countdown && (
                <div className="flex justify-center">
                  <InlineCountdown countdown={countdown} label={countdownTitle} darkChip />
                </div>
              )}

              {event.discountCode && (
                <div className="flex justify-center">
                  <CodeChip
                    code={event.discountCode}
                    copied={copied}
                    onCopyCode={onCopyCode}
                    className="bg-white/10 border-amber-400/40 text-amber-200 hover:border-amber-300"
                  />
                </div>
              )}

              <div className="pt-1 flex items-center gap-3">
                <PopupCTA
                  event={event}
                  isPreview={isPreview}
                  onClose={onClose}
                  className="group flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 text-slate-950 font-extrabold text-sm shadow-lg shadow-amber-500/25 hover:opacity-95 transition-all"
                />
                <button type="button" onClick={onClose} className="px-4 py-3 rounded-full text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/10 transition-colors">
                  Dismiss
                </button>
              </div>
            </div>
            {autoBar}
          </div>
        </motion.div>
      </motion.div>
    );
  }

  // ── 4. HOLIDAY: Festive Floating Crest + Confetti Sprinkles Greeting Card
  if (type === 'holiday') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-[110] flex items-center justify-center bg-[#18142c]/80 backdrop-blur-md p-4 pt-16"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 25 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[420px]"
        >
          {/* Floating Holiday Crest & Sprinkles (or Custom SVG) */}
          <div className="relative z-20 flex justify-center -mb-10 pointer-events-none">
            {sanitizeSvg(event.customSvg) ? (
              <CustomSvgIllustration svg={event.customSvg} className="w-24 h-24" />
            ) : (
              <HolidayCrestSvg />
            )}
          </div>

          <div className="relative rounded-[28px] bg-[#fffdf8] dark:bg-[#171526] p-2.5 shadow-2xl border border-amber-400/35">
            <div className="relative rounded-[20px] border border-amber-500/25 dark:border-amber-400/20 px-6 sm:px-7 pt-12 pb-6 text-center text-slate-900 dark:text-white space-y-4">
              <div className="absolute top-3 right-3 flex items-center gap-1.5">
                {isPreview && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-bold uppercase">
                    Preview
                  </span>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close popup"
                  className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
                >
                  <X size={15} />
                </button>
              </div>

              {event.imageUrl && (
                <img src={event.imageUrl} alt={event.title} className="w-full h-36 object-cover rounded-2xl mb-1" />
              )}

              <div className="space-y-1.5">
                <span className="inline-block text-[11px] font-extrabold uppercase tracking-[0.25em] text-amber-600 dark:text-amber-400">
                  Holiday Greeting
                </span>
                <h3 className="font-heading text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                  {event.title || 'Happy Holidays'}
                </h3>
              </div>

              {event.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mx-auto">
                  {event.description}
                </p>
              )}

              {countdown && (
                <div className="flex justify-center">
                  <InlineCountdown countdown={countdown} label={countdownTitle} />
                </div>
              )}

              {event.discountCode && (
                <div className="flex justify-center">
                  <CodeChip
                    code={event.discountCode}
                    copied={copied}
                    onCopyCode={onCopyCode}
                    className="bg-amber-500/10 border-amber-500/35 text-amber-700 dark:text-amber-300"
                  />
                </div>
              )}

              <div className="pt-2 space-y-2.5">
                <PopupCTA
                  event={event}
                  isPreview={isPreview}
                  onClose={onClose}
                  className="group w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white font-extrabold text-sm shadow-lg shadow-amber-500/25 hover:opacity-95 transition-all"
                />
                <div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-slate-700 dark:hover:text-white underline underline-offset-4 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
            {autoBar}
          </div>
        </motion.div>
      </motion.div>
    );
  }

  // ── 5. INVITATION: Formal Luxury RSVP Card with Wax Seal
  if (type === 'invitation') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4 pt-12"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.93, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[430px]"
        >
          {/* Floating Envelope & Wax Seal (or Custom SVG) */}
          <div className="relative z-20 flex justify-center -mb-9 pointer-events-none">
            {sanitizeSvg(event.customSvg) ? (
              <CustomSvgIllustration svg={event.customSvg} className="w-20 h-20" />
            ) : (
              <InvitationEnvelopeSvg />
            )}
          </div>

          <div className="relative rounded-3xl bg-[#0f172a] text-white border border-amber-300/30 shadow-2xl overflow-hidden">
            <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
              {isPreview && <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-[10px] font-bold uppercase">Preview</span>}
              <button type="button" onClick={onClose} aria-label="Close popup" className="w-7 h-7 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white transition-colors">
                <X size={15} />
              </button>
            </div>

            {event.imageUrl && (
              <div className="px-6 pt-12">
                <img src={event.imageUrl} alt={event.title} className="w-full h-36 object-cover rounded-2xl border border-amber-300/20" />
              </div>
            )}

            <div className={`px-7 ${event.imageUrl ? 'pt-4' : 'pt-12'} pb-7 text-center space-y-4`}>
              <span className="inline-block text-[11px] font-bold uppercase tracking-[0.28em] text-amber-300">
                You Are Invited
              </span>

              <h3 className="font-heading text-2xl sm:text-[27px] font-extrabold tracking-tight leading-snug">
                {event.title || 'Exclusive Invitation'}
              </h3>

              <div className="w-12 h-px bg-amber-300/40 mx-auto" />

              {event.description && (
                <p className="text-sm text-slate-300 leading-relaxed">
                  {event.description}
                </p>
              )}

              {countdown && (
                <div className="flex justify-center">
                  <InlineCountdown countdown={countdown} label={countdownTitle} darkChip />
                </div>
              )}

              {event.discountCode && (
                <div className="flex justify-center">
                  <CodeChip
                    code={event.discountCode}
                    copied={copied}
                    onCopyCode={onCopyCode}
                    className="bg-white/5 border-amber-300/40 text-amber-200"
                  />
                </div>
              )}

              <div className="pt-2 flex items-center gap-3">
                <PopupCTA
                  event={event}
                  isPreview={isPreview}
                  onClose={onClose}
                  className="group flex-1 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm shadow-lg transition-all"
                />
                <button type="button" onClick={onClose} className="px-4 py-3 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/10 transition-colors">
                  Decline
                </button>
              </div>
            </div>
            {autoBar}
          </div>
        </motion.div>
      </motion.div>
    );
  }

  // ── 6. UPDATE / NEWS: Clean SaaS Editorial Briefing Card (Left-Aligned)
  if (type === 'update') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 350, damping: 28 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-[460px]"
        >
          <div className="relative rounded-2xl bg-white dark:bg-[#11131f] text-slate-900 dark:text-white shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
            {/* Clean Top Bar */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Latest Update &amp; News
                </span>
                {isPreview && <span className="px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-[10px] font-bold uppercase">Preview</span>}
              </div>
              <button type="button" onClick={onClose} aria-label="Close popup" className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors">
                <X size={15} />
              </button>
            </div>

            {event.imageUrl && (
              <img src={event.imageUrl} alt={event.title} className="w-full h-44 object-cover" />
            )}

            <div className="p-6 space-y-4">
              {sanitizeSvg(event.customSvg) && (
                <div className="flex justify-start">
                  <CustomSvgIllustration svg={event.customSvg} className="w-14 h-14" />
                </div>
              )}

              <h3 className="font-heading text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">
                {event.title || 'Important Update'}
              </h3>

              {event.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {event.description}
                </p>
              )}

              {(countdown || event.discountCode) && (
                <div className="flex flex-wrap items-center gap-2">
                  <InlineCountdown countdown={countdown} label={countdownTitle} />
                  <CodeChip
                    code={event.discountCode}
                    copied={copied}
                    onCopyCode={onCopyCode}
                    className="bg-slate-100 dark:bg-white/5 border-slate-300 dark:border-white/20"
                  />
                </div>
              )}

              <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-100 dark:border-white/10">
                <button type="button" onClick={onClose} className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors">
                  Got it, close
                </button>
                <PopupCTA
                  event={event}
                  isPreview={isPreview}
                  onClose={onClose}
                  className={`group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm ${accent.btn}`}
                />
              </div>
            </div>
            {autoBar}
          </div>
        </motion.div>
      </motion.div>
    );
  }

  // ── 7. ANNOUNCEMENT / EVENT (Default): Floating 3D Megaphone + Confetti Sprinkles
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[#14162e]/80 backdrop-blur-md p-4 pt-16"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 330, damping: 25 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[420px]"
      >
        {/* Floating 3D Megaphone & Sprinkles (or Custom SVG) */}
        <div className="relative z-20 flex justify-center -mb-10 pointer-events-none">
          {sanitizeSvg(event.customSvg) ? (
            <CustomSvgIllustration svg={event.customSvg} className="w-24 h-24" />
          ) : (
            <AnnouncementMegaphoneSvg />
          )}
        </div>

        <div className={`pointer-events-none absolute -inset-2 rounded-[28px] ${accent.glow} blur-2xl opacity-45`} />

        <div className="relative rounded-[28px] bg-white dark:bg-[#121426] border border-slate-200/90 dark:border-white/10 shadow-2xl overflow-hidden text-slate-900 dark:text-white">
          <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
            {isPreview && (
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-500 dark:text-indigo-300 text-[10px] font-bold uppercase tracking-wider">
                Preview
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close popup"
              className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
            >
              <X size={15} />
            </button>
          </div>

          {event.imageUrl && (
            <div className="px-5 pt-12">
              <img src={event.imageUrl} alt={event.title || 'Event banner'} className="w-full h-36 object-cover rounded-2xl" />
            </div>
          )}

          <div className={`px-7 ${event.imageUrl ? 'pt-4' : 'pt-12'} pb-7 text-center space-y-4`}>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest ${accent.badge}`}>
              <PopupIcon size={12} />
              {typeMeta.label}
            </span>

            <h3 className="font-heading text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              {event.title || 'Big Announcement'}
            </h3>

            {event.description && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {event.description}
              </p>
            )}

            {countdown && (
              <div className="flex justify-center">
                <InlineCountdown countdown={countdown} label={countdownTitle} />
              </div>
            )}

            {event.discountCode && (
              <div className="flex justify-center">
                <CodeChip
                  code={event.discountCode}
                  copied={copied}
                  onCopyCode={onCopyCode}
                  className="bg-slate-100 dark:bg-white/[0.05] border-slate-300 dark:border-white/20"
                />
              </div>
            )}

            <div className="pt-1 space-y-3">
              <PopupCTA
                event={event}
                isPreview={isPreview}
                onClose={onClose}
                className={`group w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-extrabold text-sm shadow-lg hover:opacity-95 transition-all ${accent.btn}`}
              />
              <div>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-xs font-bold uppercase tracking-wider text-slate-400 hover:text-slate-700 dark:hover:text-white underline underline-offset-4 transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>

          {autoBar}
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
