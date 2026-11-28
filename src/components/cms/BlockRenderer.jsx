import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { renderIcon, renderIconAsset } from './blockIcons';
import {
  ChevronDown, Check, ArrowRight, Star, ExternalLink,
  Play, Phone, Mail, MapPin, Sparkles, Building2, Send, Plus,
  Calendar, Clock, Tag, Copy, Gift
} from 'lucide-react';
import Reveal from '../common/Reveal';

const EVENT_ACCENTS = {
  purple: {
    border: 'border-bloom-primary/35',
    bg: 'from-bloom-primary/15 via-purple-500/10 to-bloom-blue/10',
    badge: 'bg-bloom-primary text-white',
    pill: 'bg-bloom-primary/15 text-bloom-primary border-bloom-primary/30',
    btn: 'bg-gradient-to-r from-bloom-primary to-bloom-blue text-white',
  },
  emerald: {
    border: 'border-emerald-500/35',
    bg: 'from-emerald-500/15 via-teal-500/10 to-cyan-500/10',
    badge: 'bg-emerald-600 text-white',
    pill: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    btn: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white',
  },
  amber: {
    border: 'border-amber-500/35',
    bg: 'from-amber-500/15 via-orange-500/10 to-yellow-500/10',
    badge: 'bg-amber-600 text-white',
    pill: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    btn: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white',
  },
  rose: {
    border: 'border-rose-500/35',
    bg: 'from-rose-500/15 via-pink-500/10 to-red-500/10',
    badge: 'bg-rose-600 text-white',
    pill: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
    btn: 'bg-gradient-to-r from-rose-500 to-pink-500 text-white',
  },
};

const PromoEventBlock = ({ data, wrapperProps, isEditor }) => {
  const [now, setNow] = useState(() => Date.now());
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const startMs = data.startDate ? new Date(data.startDate).getTime() : null;
  const endMs = data.endDate ? new Date(data.endDate).getTime() : null;
  const isBeforeStart = Boolean(startMs && !Number.isNaN(startMs) && now < startMs);
  const isExpired = Boolean(endMs && !Number.isNaN(endMs) && now >= endMs);

  // On live published site, auto-hide before startDate and auto-remove after endDate
  if (!isEditor) {
    if (isBeforeStart) return null;
    if (isExpired && data.autoHideOnEnd !== false) return null;
  }

  const targetMs = isBeforeStart ? startMs : endMs;
  const diffMs = targetMs ? Math.max(0, targetMs - now) : 0;
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
  const seconds = Math.floor((diffMs / 1000) % 60);

  const accent = EVENT_ACCENTS[data.accentColor] || EVENT_ACCENTS.purple;
  const EventIcon = data.eventType === 'holiday' ? Gift : data.eventType === 'discount' ? Tag : Calendar;

  const handleCopyCode = (e) => {
    e.stopPropagation();
    if (!data.discountCode) return;
    navigator.clipboard.writeText(data.discountCode).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    });
  };

  return (
    <section {...wrapperProps} className="container mx-auto max-w-6xl px-4 py-8">
      <div className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${accent.bg} border ${accent.border} p-6 sm:p-8 lg:p-10 shadow-lg`}>
        {/* Editor Schedule Status Pill */}
        {isEditor && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/60 dark:border-white/10 text-[11px]">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold ${
              isExpired
                ? 'bg-rose-500/15 text-rose-500'
                : isBeforeStart
                ? 'bg-amber-500/15 text-amber-500'
                : 'bg-emerald-500/15 text-emerald-500'
            }`}>
              <Clock size={12} />
              {isExpired
                ? 'Ended (Auto-Hidden on Live Site)'
                : isBeforeStart
                ? `Scheduled (Starts ${new Date(startMs).toLocaleString()})`
                : 'Live & Active'}
            </span>
            {endMs && (
              <span className="text-slate-500 dark:text-gray-400 font-mono">
                Ends: {new Date(endMs).toLocaleString()}
              </span>
            )}
          </div>
        )}

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left Content */}
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${accent.badge}`}>
                <EventIcon size={13} />
                {data.badgeText || (data.eventType || 'Offer')}
              </span>
              {data.discountValue && (
                <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${accent.pill}`}>
                  {data.discountValue}
                </span>
              )}
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {data.title}
            </h2>

            {data.subtitle && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-gray-300 leading-relaxed">
                {data.subtitle}
              </p>
            )}

            {/* Promo Code + CTA */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {data.discountCode && !isExpired && (
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-black/40 border border-dashed border-slate-300 dark:border-white/25 text-xs font-mono font-bold text-slate-800 dark:text-white hover:border-bloom-primary transition-colors"
                >
                  <span>CODE: {data.discountCode}</span>
                  {copiedCode ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} className="opacity-70" />}
                </button>
              )}

              {data.btnText && !isExpired && (
                <Link
                  to={data.btnUrl || '/contact'}
                  className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-sm shadow-md hover:scale-[1.02] transition-all ${accent.btn}`}
                >
                  <span>{data.btnText}</span>
                  <ArrowRight size={16} />
                </Link>
              )}
            </div>
          </div>

          {/* Right Countdown */}
          {data.showCountdown !== false && targetMs && !isExpired && (
            <div className="shrink-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-2 lg:text-right">
                {isBeforeStart ? 'Starts In' : 'Ends In'}
              </p>
              <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {[
                  { label: 'Days', value: days },
                  { label: 'Hours', value: hours },
                  { label: 'Mins', value: minutes },
                  { label: 'Secs', value: seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="w-16 sm:w-18 py-2.5 px-2 rounded-2xl bg-white/85 dark:bg-black/45 border border-slate-200/80 dark:border-white/10 text-center shadow-sm"
                  >
                    <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white leading-none">
                      {String(unit.value).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mt-1">
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isExpired && !data.autoHideOnEnd && (
            <div className="px-4 py-2.5 rounded-xl bg-slate-200/70 dark:bg-white/10 text-xs font-bold text-slate-700 dark:text-gray-300">
              {data.endedMessage || 'This promotion has ended.'}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

const BlockRenderer = ({ block, previewMode = false, isSelected = false, onSelect = null, onAddGridCard = null, onAddColumn = null, onAddColumnItem = null }) => {
  const { type, data = {} } = block;
  // If `inline` is true the block becomes inline-block so other blocks can sit beside it.
  // Optional `width` (e.g. 'w-1/2', 'w-1/3') controls its size; defaults to auto.
  const layoutClass = data.inline
    ? `${data.width || 'w-auto'} inline-block align-top`
    : 'w-full';
  const innerContainer = data.inline ? '' : 'container mx-auto max-w-5xl';

  const wrapperProps = onSelect ? {
    onClick: (e) => {
      e.stopPropagation();
      onSelect(block);
    },
    className: `relative transition-all duration-200 cursor-pointer ${
      isSelected ? 'ring-2 ring-bloom-primary ring-offset-2 ring-offset-bloom-dark rounded-xl' : 'hover:ring-1 hover:ring-bloom-primary/40'
    } ${layoutClass}`
  } : {};

  const renderBlockContent = () => {
  if (type === 'container') {
    const children = Array.isArray(block.children) ? block.children : [];
    return (
      <div
        {...wrapperProps}
        className="w-full min-h-24 border border-dashed border-bloom-primary/30 rounded-xl"
        style={{
          display: 'flex',
          justifyContent: block.justifyContent || 'flex-start',
          alignItems: block.alignItems || 'flex-start',
          gap: `${block.gap || 0}px`,
          flexWrap: 'wrap'
        }}
      >
        {children.map((child) => {
          const snapshot = child.layoutSnapshot || {};
          const widthPct = snapshot.widthPct ?? child.widthPct ?? 100;
          return (
            <div
              key={child.id}
              style={{
                width: `${widthPct}%`,
                minWidth: '0',
                height: snapshot.heightPx ? `${snapshot.heightPx}px` : undefined,
                overflow: snapshot.heightPx ? 'hidden' : undefined,
                flex: widthPct < 100 ? `0 0 ${widthPct}%` : '1 1 100%'
              }}
              className="box-border"
            >
              <BlockRenderer block={child} previewMode={previewMode} />
            </div>
          );
        })}
        {!previewMode && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onAddGridCard?.();
            }}
            className="h-40 rounded-2xl border-2 border-dashed border-bloom-primary/35 bg-bloom-primary/[0.03] hover:bg-bloom-primary/[0.07] text-bloom-primary flex flex-col items-center justify-center gap-2 transition-colors"
          >
            <span className="w-10 h-10 rounded-full border border-bloom-primary/40 flex items-center justify-center">
              <Plus size={20} />
            </span>
            <span className="text-xs font-bold">Add Card</span>
          </button>
        )}
      </div>
    );
  }
  // ───────────────────────────────────────────────────────────────────────────
  // BASICS: HEADING
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'heading') {
    const alignClass = data.alignment === 'center' ? 'text-center' : data.alignment === 'right' ? 'text-right' : 'text-left';
    return (
      <div {...wrapperProps} className={`py-6 px-4 container mx-auto max-w-5xl ${alignClass}`}>
        {data.level === 'h1' ? (
          <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 dark:text-white mb-2">{data.text}</h1>
        ) : data.level === 'h3' ? (
          <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">{data.text}</h3>
        ) : data.level === 'h4' ? (
          <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{data.text}</h4>
        ) : (
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-2">{data.text}</h2>
        )}
        {data.subtitle && (
          <p className="text-slate-600 dark:text-gray-400 text-base sm:text-lg">{data.subtitle}</p>
        )}
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // BASICS: TEXT PARAGRAPH
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'text') {
    const sizeClass = data.size === 'large' ? 'text-lg sm:text-xl leading-relaxed' : data.size === 'small' ? 'text-xs sm:text-sm' : 'text-base sm:text-lg leading-relaxed';
    const alignClass = data.alignment === 'center' ? 'text-center mx-auto' : data.alignment === 'right' ? 'text-right ml-auto' : 'text-left';
    return (
      <div {...wrapperProps} className="py-4 px-4 container mx-auto max-w-4xl">
        <p className={`text-slate-600 dark:text-gray-300 ${sizeClass} ${alignClass}`}>
          {data.content}
        </p>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // BASICS: BULLET / CHECKLIST (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'bulletList') {
    const variant = data.designVariant || 'classic';
    const items = data.items || [];
    return (
      <div {...wrapperProps} className="py-6 px-4 container mx-auto max-w-4xl">
        {data.title && (
          <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-4">{data.title}</h4>
        )}
        {variant === 'numbered' ? (
          <ol className="space-y-3">
            {items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3.5 p-3 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/10">
                <span className="w-6 h-6 rounded-lg bg-bloom-primary text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 font-mono">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="text-sm sm:text-base text-slate-700 dark:text-gray-300">{item}</span>
              </li>
            ))}
          </ol>
        ) : variant === 'cards' ? (
          <div className="grid sm:grid-cols-2 gap-3">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-start gap-3 p-4 rounded-xl bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 shadow-sm">
                <div className="w-5 h-5 rounded-full bg-bloom-primary/15 text-bloom-primary flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={12} strokeWidth={3} />
                </div>
                <span className="text-sm text-slate-700 dark:text-gray-300 font-medium">{item}</span>
              </div>
            ))}
          </div>
        ) : variant === 'timeline' ? (
          <ul className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-bloom-primary/30">
            {items.map((item, idx) => (
              <li key={idx} className="relative flex items-start gap-3">
                <span className="absolute -left-[22px] top-1.5 w-3 h-3 rounded-full bg-bloom-primary ring-4 ring-bloom-primary/20" />
                <span className="text-sm sm:text-base text-slate-700 dark:text-gray-300">{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="space-y-3">
            {items.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 mt-0.5">
                  <Check size={12} strokeWidth={3} />
                </div>
                <span className="text-sm sm:text-base text-slate-700 dark:text-gray-300">{item}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // BASICS: IMAGE (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'image') {
    const variant = data.designVariant || 'classic';
    const src = data.imageUrl || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1200&auto=format&fit=crop';
    const alt = data.alt || 'Visual presentation';

    if (variant === 'polaroid') {
      return (
        <div {...wrapperProps} className="py-8 px-4 container mx-auto max-w-4xl">
          <div className="bg-white dark:bg-slate-900 p-4 pb-6 rounded-xl shadow-2xl border border-slate-200 dark:border-white/10">
            <img src={src} alt={alt} className="w-full h-auto max-h-[480px] object-cover rounded-lg" />
            {data.caption && (
              <p className="mt-4 text-center text-sm font-semibold text-slate-700 dark:text-gray-300">{data.caption}</p>
            )}
          </div>
        </div>
      );
    }

    if (variant === 'overlay') {
      return (
        <div {...wrapperProps} className="py-8 px-4 container mx-auto max-w-5xl">
          <div className="relative rounded-2xl overflow-hidden shadow-2xl">
            <img src={src} alt={alt} className="w-full h-auto max-h-[500px] object-cover" />
            {data.caption && (
              <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/85 via-black/40 to-transparent">
                <p className="text-sm sm:text-base font-semibold text-white">{data.caption}</p>
              </div>
            )}
          </div>
        </div>
      );
    }

    if (variant === 'spotlight') {
      return (
        <div {...wrapperProps} className="py-10 px-4 container mx-auto max-w-5xl">
          <div className="relative">
            <div className="absolute -inset-2 bg-gradient-to-r from-bloom-primary/25 to-bloom-blue/25 rounded-3xl blur-xl opacity-70" />
            <div className="relative rounded-2xl overflow-hidden shadow-xl">
              <img src={src} alt={alt} className="w-full h-auto max-h-[500px] object-cover" />
            </div>
            {data.caption && (
              <p className="mt-3 text-center text-xs font-medium text-slate-500 dark:text-gray-400">{data.caption}</p>
            )}
          </div>
        </div>
      );
    }

    return (
      <div {...wrapperProps} className="py-8 px-4 container mx-auto max-w-5xl">
        <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-xl bg-slate-900">
          <img
            src={src}
            alt={alt}
            className="w-full h-auto max-h-[500px] object-cover"
          />
          {data.caption && (
            <div className="p-3 bg-white/95 dark:bg-bloom-dark/95 border-t border-slate-200 dark:border-white/10 text-xs text-slate-500 dark:text-gray-400 text-center">
              {data.caption}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // BASICS: BUTTON CTA
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'button') {
    const alignClass = data.alignment === 'left' ? 'justify-start' : data.alignment === 'right' ? 'justify-end' : 'justify-center';
    return (
      <div {...wrapperProps} className={`py-6 px-4 container mx-auto max-w-4xl flex ${alignClass}`}>
        <Link
          to={data.url || '/contact'}
          className="px-8 py-4 rounded-xl font-bold text-white bg-gradient-to-r from-bloom-primary to-bloom-blue hover:shadow-xl hover:shadow-bloom-primary/30 hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2"
        >
          <span>{data.label || 'Click Here'}</span>
          <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // BASICS: DIVIDER & SPACER
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'divider') {
    return (
      <div {...wrapperProps} className="container mx-auto max-w-5xl px-4 py-4">
        <hr className={`border-slate-200 dark:border-white/10 ${data.style === 'dashed' ? 'border-dashed' : ''}`} />
      </div>
    );
  }

  if (type === 'spacer') {
    return (
      <div
        {...wrapperProps}
        style={{ height: `${data.height || 48}px` }}
        className="w-full"
      />
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // HERO SECTION
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'hero') {
    const isCenter = data.alignment !== 'left';
    return (
      <section {...wrapperProps} className="w-full relative pt-24 pb-20 md:pt-32 md:pb-28 overflow-hidden bg-white dark:bg-bloom-dark text-slate-900 dark:text-white transition-colors duration-300">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-bloom-primary/20 via-purple-500/15 to-bloom-secondary/20 rounded-full blur-[120px] pointer-events-none -z-0"></div>
        {data.bgImageUrl && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-10 pointer-events-none -z-0"
            style={{ backgroundImage: `url(${data.bgImageUrl})` }}
          />
        )}

        <div className="container mx-auto px-4 relative z-10">
          <div className={`max-w-4xl ${isCenter ? 'mx-auto text-center' : 'text-left'}`}>
            {data.badgeText && (
              <Reveal delay={100} className={isCenter ? 'mx-auto' : ''}>
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-6 backdrop-blur-md shadow-sm">
                  {data.badgeIcon && renderIcon(data.badgeIcon, "w-4 h-4 text-bloom-primary")}
                  <span>{data.badgeText}</span>
                </div>
              </Reveal>
            )}

            <Reveal delay={200} width="100%" className={isCenter ? 'w-full mx-auto' : 'w-full'}>
              <h1 className={`text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.15] mb-6 text-slate-900 dark:text-white ${isCenter ? 'text-center' : 'text-left'}`}>
                {data.title}
              </h1>
            </Reveal>

            {data.subtitle && (
              <Reveal delay={300} width="100%" className={isCenter ? 'w-full mx-auto' : 'w-full'}>
                <p className={`text-lg sm:text-xl text-slate-600 dark:text-gray-300 leading-relaxed mb-10 max-w-2xl ${isCenter ? 'mx-auto text-center' : 'text-left'}`}>
                  {data.subtitle}
                </p>
              </Reveal>
            )}

            {(data.primaryBtnText || data.secondaryBtnText) && (
              <Reveal delay={400} width="100%" className={isCenter ? 'w-full mx-auto' : 'w-full'}>
                <div className={`flex flex-wrap items-center gap-4 ${isCenter ? 'justify-center' : 'justify-start'}`}>
                  {data.primaryBtnText && (
                    data.primaryBtnUrl?.startsWith('http') ? (
                      <a
                        href={data.primaryBtnUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-8 py-4 rounded-xl font-bold text-white bg-gradient-to-r from-bloom-primary to-bloom-blue hover:shadow-xl hover:shadow-bloom-primary/30 hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2"
                      >
                        <span>{data.primaryBtnText}</span>
                        <ArrowRight size={18} />
                      </a>
                    ) : (
                      <Link
                        to={data.primaryBtnUrl || '/contact'}
                        className="px-8 py-4 rounded-xl font-bold text-white bg-gradient-to-r from-bloom-primary to-bloom-blue hover:shadow-xl hover:shadow-bloom-primary/30 hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2"
                      >
                        <span>{data.primaryBtnText}</span>
                        <ArrowRight size={18} />
                      </Link>
                    )
                  )}

                  {data.secondaryBtnText && (
                    <Link
                      to={data.secondaryBtnUrl || '#'}
                      className="px-8 py-4 rounded-xl font-bold text-slate-800 dark:text-white bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10 transition-all duration-300 flex items-center gap-2"
                    >
                      <span>{data.secondaryBtnText}</span>
                    </Link>
                  )}
                </div>
              </Reveal>
            )}

            {data.showStats && data.stats && data.stats.length > 0 && (
              <Reveal delay={500} width="100%" className="w-full mx-auto">
                <div className="mt-14 pt-10 border-t border-slate-200/80 dark:border-white/10 grid grid-cols-2 sm:grid-cols-3 gap-6 max-w-2xl mx-auto">
                  {data.stats.map((st, idx) => (
                    <div key={idx} className="text-center">
                      <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                        {st.value}
                      </div>
                      <div className="text-xs sm:text-sm text-slate-500 dark:text-gray-400 mt-1 font-medium">
                        {st.label}
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // FEATURE GRID SECTION
  // ───────────────────────────────────────────────────────────────────────────
  // ───────────────────────────────────────────────────────────────────────────
  // FEATURE GRID (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'featureGrid') {
    const variant = data.designVariant || 'classic';
    const items = data.items || [];
    const alignment = data.alignment || (
      block.justifyContent === 'center' ? 'center' :
      block.justifyContent === 'flex-end' ? 'right' :
      block.justifyContent === 'flex-start' ? 'left' : 'center'
    );
    const isCenter = alignment === 'center';
    const isRight = alignment === 'right';
    const headerAlignClass = isCenter ? 'text-center mx-auto' : isRight ? 'text-right ml-auto' : 'text-left';

    const colClass = variant === 'horizontal'
      ? 'md:grid-cols-2'
      : data.columns === 2 || items.length === 2
        ? 'md:grid-cols-2 max-w-4xl mx-auto'
        : data.columns === 4 || (items.length >= 4 && !data.columns)
          ? 'sm:grid-cols-2 lg:grid-cols-4'
          : 'sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto';

    const gapStyle = (block.gap || data.gap) ? { gap: `${block.gap || data.gap}px` } : undefined;

    return (
      <section {...wrapperProps} className="w-full py-20 bg-slate-50/60 dark:bg-bloom-dark/60 text-slate-900 dark:text-white relative transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className={`max-w-3xl mb-14 ${headerAlignClass}`}>
            {data.badgeText && (
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-3">
                {data.badgeText}
              </span>
            )}
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
              {data.title}
            </h2>
            {data.subtitle && (
              <p className="text-base sm:text-lg text-slate-600 dark:text-gray-400 leading-relaxed">
                {data.subtitle}
              </p>
            )}
          </div>

          <div className={`grid ${colClass} gap-6 md:gap-8`} style={gapStyle}>
            {(data.items || []).map((item, idx) => {
              if (variant === 'minimal') {
                return (
                  <Reveal key={item.id || idx} delay={idx * 80} width="100%" height="100%" className="w-full h-full">
                    <div className="w-full h-full pt-5 border-t-2 border-bloom-primary/50 hover:border-bloom-primary transition-colors flex flex-col justify-between group">
                      <div>
                        <div className="flex items-center gap-2.5 mb-3 text-bloom-primary">
                          {renderIconAsset(item, 'text-bloom-primary')}
                          {item.badge && <span className="text-[11px] font-bold uppercase tracking-wider">{item.badge}</span>}
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{item.title}</h3>
                        <p className="text-slate-600 dark:text-gray-400 text-sm leading-relaxed mb-4">{item.description}</p>
                      </div>
                      {item.linkText && (
                        <Link to={item.linkUrl || '/contact'} className="inline-flex items-center gap-1.5 text-sm font-bold text-bloom-primary hover:underline">
                          <span>{item.linkText}</span>
                          <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>
                  </Reveal>
                );
              }

              if (variant === 'horizontal') {
                return (
                  <Reveal key={item.id || idx} delay={idx * 80} width="100%" height="100%" className="w-full h-full">
                    <div className="w-full h-full bg-white dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/10 rounded-2xl p-6 flex items-start gap-5 hover:border-bloom-primary/40 hover:shadow-lg transition-all duration-300 group">
                      <div className="w-12 h-12 rounded-xl bg-bloom-primary/10 text-bloom-primary flex items-center justify-center shrink-0 group-hover:bg-bloom-primary group-hover:text-white transition-colors">
                        {renderIconAsset(item, 'text-bloom-primary')}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <h3 className="text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
                          {item.badge && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-bloom-primary/10 text-bloom-primary">{item.badge}</span>
                          )}
                        </div>
                        <p className="text-slate-600 dark:text-gray-400 text-sm leading-relaxed mb-3">{item.description}</p>
                        {item.linkText && (
                          <Link to={item.linkUrl || '/contact'} className="inline-flex items-center gap-1 text-xs font-bold text-bloom-primary hover:underline">
                            <span>{item.linkText}</span>
                            <ArrowRight size={12} />
                          </Link>
                        )}
                      </div>
                    </div>
                  </Reveal>
                );
              }

              if (variant === 'gradient') {
                return (
                  <Reveal key={item.id || idx} delay={idx * 80} width="100%" height="100%" className="w-full h-full">
                    <div className="w-full h-full bg-gradient-to-br from-bloom-primary/10 via-white to-bloom-blue/10 dark:from-bloom-primary/15 dark:via-white/[0.03] dark:to-bloom-blue/15 border border-bloom-primary/25 rounded-2xl p-7 text-center flex flex-col justify-between hover:shadow-xl hover:shadow-bloom-primary/10 transition-all duration-300 group">
                      <div>
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-bloom-primary to-bloom-blue text-white flex items-center justify-center mx-auto mb-5 shadow-lg shadow-bloom-primary/25 group-hover:scale-110 transition-transform">
                          {renderIconAsset(item, 'text-bloom-primary')}
                        </div>
                        {item.badge && (
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-bloom-primary/15 text-bloom-primary mb-2">
                            {item.badge}
                          </span>
                        )}
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2.5">{item.title}</h3>
                        <p className="text-slate-600 dark:text-gray-300 text-sm leading-relaxed mb-5">{item.description}</p>
                      </div>
                      {item.linkText && (
                        <Link to={item.linkUrl || '/contact'} className="inline-flex items-center justify-center gap-1.5 text-sm font-bold text-bloom-primary hover:underline">
                          <span>{item.linkText}</span>
                          <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>
                  </Reveal>
                );
              }

              return (
                <Reveal key={item.id || idx} delay={idx * 80} width="100%" height="100%" className="w-full h-full">
                  <div className="w-full h-full bg-white dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/10 rounded-2xl p-7 hover:border-bloom-primary/40 dark:hover:border-bloom-primary/40 hover:shadow-xl dark:hover:shadow-bloom-primary/5 transition-all duration-300 group flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <div className="w-12 h-12 rounded-xl bg-bloom-primary/10 text-bloom-primary flex items-center justify-center group-hover:scale-110 group-hover:bg-bloom-primary group-hover:text-white transition-all duration-300">
                          {renderIconAsset(item, 'text-bloom-primary')}
                        </div>
                        {item.badge && (
                          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-gray-300 border border-slate-200 dark:border-white/5">
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3 group-hover:text-bloom-primary dark:group-hover:text-bloom-blue transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-slate-600 dark:text-gray-400 text-sm leading-relaxed mb-6">
                        {item.description}
                      </p>
                    </div>

                    {item.linkText && (
                      <div className="pt-4 border-t border-slate-100 dark:border-white/5">
                        <Link
                          to={item.linkUrl || '/contact'}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-bloom-primary hover:underline"
                        >
                          <span>{item.linkText}</span>
                          <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                      </div>
                    )}
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PHOTO GALLERY GRID (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'photoGallery') {
    const variant = data.designVariant || 'classic';
    const images = data.images || [];
    return (
      <section {...wrapperProps} className="py-20 bg-white dark:bg-bloom-dark text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-14">
            {data.badgeText && (
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-3">
                {data.badgeText}
              </span>
            )}
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">{data.title}</h2>
            {data.subtitle && <p className="text-slate-600 dark:text-gray-400 text-base">{data.subtitle}</p>}
          </div>

          {variant === 'framed' ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {images.map((img, idx) => (
                <div key={idx} className="rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] shadow-md group">
                  <div className="aspect-[4/3] overflow-hidden">
                    <img src={img.url} alt={img.caption || 'Gallery'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                  {img.caption && (
                    <div className="p-3.5 text-xs font-semibold text-slate-700 dark:text-gray-300">{img.caption}</div>
                  )}
                </div>
              ))}
            </div>
          ) : variant === 'masonry' ? (
            <div className="grid md:grid-cols-3 gap-5">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className={`group rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-lg relative bg-slate-900 ${
                    idx === 0 ? 'md:col-span-2 md:row-span-2 min-h-[320px]' : 'aspect-[4/3]'
                  }`}
                >
                  <img src={img.url} alt={img.caption || 'Gallery'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  {img.caption && (
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent flex items-end p-4">
                      <span className="text-xs sm:text-sm text-white font-semibold">{img.caption}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : variant === 'strip' ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {images.map((img, idx) => (
                <div key={idx} className="group rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-lg relative aspect-video bg-slate-900">
                  <img src={img.url} alt={img.caption || 'Gallery'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  {img.caption && (
                    <div className="absolute inset-x-0 bottom-0 p-3.5 bg-black/65 backdrop-blur-sm">
                      <span className="text-xs text-white font-medium">{img.caption}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {images.map((img, idx) => (
                <div key={idx} className="group rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-lg relative aspect-square bg-slate-900">
                  <img src={img.url} alt={img.caption || 'Gallery'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  {img.caption && (
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-4">
                      <span className="text-xs text-white font-medium">{img.caption}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PARTNERS LOGO STRIP
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'partners') {
    return (
      <section {...wrapperProps} className="py-12 bg-slate-50/50 dark:bg-bloom-dark/50 border-y border-slate-200/80 dark:border-white/5 transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-6xl text-center">
          {data.title && (
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-gray-400 mb-8">
              {data.title}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-8 md:gap-16 opacity-75">
            {(data.logos || []).map((logo, idx) => (
              <div key={idx} className="flex items-center gap-2 text-slate-700 dark:text-gray-300 font-extrabold text-lg sm:text-xl tracking-tight">
                <Building2 size={22} className="text-bloom-primary" />
                <span>{logo.label || logo.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // STATS SECTION (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'stats') {
    const variant = data.designVariant || 'classic';
    const items = data.items || [];
    const isBanner = variant === 'banner';
    const alignment = data.alignment || (
      block.justifyContent === 'center' ? 'center' :
      block.justifyContent === 'flex-end' ? 'right' :
      block.justifyContent === 'flex-start' ? 'left' : 'center'
    );
    const isCenter = alignment === 'center';
    const isRight = alignment === 'right';
    const headerAlignClass = isCenter ? 'text-center mx-auto' : isRight ? 'text-right ml-auto' : 'text-left';

    const colClass = items.length === 1
      ? 'max-w-md mx-auto grid-cols-1'
      : items.length === 2
        ? 'max-w-2xl mx-auto sm:grid-cols-2'
        : items.length === 3
          ? 'max-w-4xl mx-auto sm:grid-cols-3'
          : 'max-w-5xl mx-auto grid-cols-2 lg:grid-cols-4';

    const gapStyle = (block.gap || data.gap) ? { gap: `${block.gap || data.gap}px` } : undefined;

    return (
      <section
        {...wrapperProps}
        className={`w-full py-20 relative transition-colors duration-300 ${
          isBanner
            ? 'bg-gradient-to-br from-slate-900 via-bloom-dark to-slate-950 text-white'
            : 'bg-white dark:bg-bloom-dark text-slate-900 dark:text-white border-y border-slate-200/80 dark:border-white/5'
        }`}
      >
        <div className="container mx-auto px-4 max-w-7xl">
          {(data.title || data.badgeText) && (
            <div className={`max-w-3xl mb-12 ${headerAlignClass}`}>
              {data.badgeText && (
                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-3">
                  {data.badgeText}
                </span>
              )}
              {data.title && (
                <h2 className={`text-3xl font-extrabold tracking-tight mb-3 ${isBanner ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                  {data.title}
                </h2>
              )}
              {data.subtitle && (
                <p className={`text-base ${isBanner ? 'text-gray-300' : 'text-slate-600 dark:text-gray-400'}`}>
                  {data.subtitle}
                </p>
              )}
            </div>
          )}

          {variant === 'minimal' ? (
            <div className={`grid ${colClass} divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-white/10`} style={gapStyle}>
              {items.map((item, idx) => (
                <div key={item.id || idx} className="w-full h-full p-6 text-center flex flex-col justify-between">
                  <div className="text-4xl sm:text-5xl font-black text-bloom-primary tracking-tight mb-1">{item.value}</div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{item.label}</div>
                  {item.subtext && <div className="text-xs text-slate-500 dark:text-gray-400 mt-1">{item.subtext}</div>}
                </div>
              ))}
            </div>
          ) : variant === 'leftAccent' ? (
            <div className={`grid ${colClass} gap-5`} style={gapStyle}>
              {items.map((item, idx) => (
                <div key={item.id || idx} className="w-full h-full bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 border-l-4 border-l-bloom-primary rounded-r-2xl p-6 text-left flex flex-col justify-between">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-3xl font-extrabold text-slate-900 dark:text-white">{item.value}</span>
                    {item.icon || item.iconUrl ? <span className="text-bloom-primary">{renderIconAsset(item)}</span> : null}
                  </div>
                  <div className="text-sm font-bold text-slate-800 dark:text-gray-200">{item.label}</div>
                  {item.subtext && <div className="text-xs text-slate-500 dark:text-gray-400 mt-1">{item.subtext}</div>}
                </div>
              ))}
            </div>
          ) : (
            <div className={`grid ${colClass} gap-5`} style={gapStyle}>
              {items.map((item, idx) => (
                <Reveal key={item.id || idx} delay={idx * 100} width="100%" height="100%" className="w-full h-full">
                  <div
                    className={`w-full h-full rounded-2xl p-6 text-center hover:scale-105 transition-all duration-300 border flex flex-col justify-between ${
                      isBanner
                        ? 'bg-white/[0.06] border-white/15 hover:border-bloom-primary/50'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/80 dark:border-white/10 hover:border-bloom-primary/30'
                    }`}
                  >
                    <div>
                      {(item.icon || item.iconUrl) && (
                        <div className="w-10 h-10 rounded-xl bg-bloom-primary/15 text-bloom-primary flex items-center justify-center mx-auto mb-3">
                          {renderIconAsset(item)}
                        </div>
                      )}
                      <div className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-1 bg-gradient-to-r from-bloom-primary to-bloom-blue bg-clip-text text-transparent">
                        {item.value}
                      </div>
                      <div className={`text-sm font-bold ${isBanner ? 'text-white' : 'text-slate-800 dark:text-gray-200'}`}>
                        {item.label}
                      </div>
                    </div>
                    {item.subtext && (
                      <div className={`text-xs mt-3 pt-2 border-t border-slate-100 dark:border-white/5 ${isBanner ? 'text-gray-400' : 'text-slate-500 dark:text-gray-400'}`}>
                        {item.subtext}
                      </div>
                    )}
                  </div>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CONTACT FORM SECTION
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'contactForm') {
    return (
      <section {...wrapperProps} className="py-20 bg-slate-50/70 dark:bg-bloom-dark/70 text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-white dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/10 rounded-3xl p-8 sm:p-12 shadow-2xl">
            <div className="text-center max-w-2xl mx-auto mb-10">
              {data.badgeText && (
                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-3">
                  {data.badgeText}
                </span>
              )}
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-3">{data.title}</h2>
              {data.subtitle && <p className="text-slate-600 dark:text-gray-400 text-sm sm:text-base">{data.subtitle}</p>}
            </div>

            <form onSubmit={(e) => { e.preventDefault(); alert('Inquiry submitted!'); }} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <input type="text" placeholder="Your Name" required className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-bloom-primary" />
                <input type="email" placeholder="Corporate Email" required className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-bloom-primary" />
              </div>
              <input type="text" placeholder="Firm / Organization" className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-bloom-primary" />
              <textarea rows={3} placeholder="Tell us about your portfolio or deal pipeline..." className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-bloom-primary" />
              <button type="submit" className="w-full py-4 bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-bold rounded-xl shadow-lg shadow-bloom-primary/25 hover:opacity-90 flex items-center justify-center gap-2">
                <span>{data.submitBtnText || 'Submit Inquiry'}</span>
                <Send size={16} />
              </button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CALLOUT QUOTE
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'quote') {
    return (
      <div {...wrapperProps} className="py-16 px-4 container mx-auto max-w-4xl text-center">
        <blockquote className="text-2xl sm:text-3xl font-extrabold text-slate-800 dark:text-gray-100 leading-snug mb-4 italic">
          "{data.quote}"
        </blockquote>
        {data.author && (
          <div className="text-sm font-bold text-bloom-primary tracking-wide uppercase">
            — {data.author}
          </div>
        )}
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CALENDLY EMBED
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'calendly') {
    return (
      <section {...wrapperProps} className="py-20 bg-white dark:bg-bloom-dark text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-4xl text-center">
          <h2 className="text-3xl font-extrabold text-slate-900 dark:text-white mb-2">{data.title}</h2>
          {data.subtitle && <p className="text-slate-600 dark:text-gray-400 text-base mb-8">{data.subtitle}</p>}
          <div className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-3xl p-8 sm:p-12 shadow-xl">
            <a
              href={data.calendlyUrl || 'https://calendly.com/gyan-offshoreminds/30min'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white bg-bloom-primary hover:bg-bloom-primary/90 shadow-xl shadow-bloom-primary/30 hover:scale-105 transition-all"
            >
              <span>Open Interactive Scheduler</span>
              <ExternalLink size={18} />
            </a>
          </div>
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // NOTICE BANNER
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'notice') {
    return (
      <div {...wrapperProps} className="container mx-auto max-w-5xl px-4 py-4">
        <div className="bg-gradient-to-r from-bloom-primary/10 via-purple-500/10 to-bloom-secondary/10 border border-bloom-primary/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm">
          <div className="flex items-center gap-3">
            <span className="px-2 py-0.5 rounded-full bg-bloom-primary text-white font-bold text-[10px] uppercase shrink-0">
              {data.badge || 'Update'}
            </span>
            <span className="text-slate-800 dark:text-gray-200 font-medium">{data.message}</span>
          </div>
          {data.btnText && (
            <Link to={data.btnUrl || '/contact'} className="text-bloom-primary font-bold hover:underline shrink-0 flex items-center gap-1">
              <span>{data.btnText}</span>
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CUSTOM EVENT / OFFER / HOLIDAY (Scheduled Auto-Start & Auto-End)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'promoEvent') {
    return <PromoEventBlock data={data} wrapperProps={wrapperProps} isEditor={Boolean(onSelect)} />;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // VIDEO PLAYER
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'videoPlayer') {
    return (
      <section {...wrapperProps} className="py-20 bg-slate-50/60 dark:bg-bloom-dark/60 text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-5xl text-center">
          {data.badgeText && (
            <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-3">
              {data.badgeText}
            </span>
          )}
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mb-3">{data.title}</h2>
          {data.subtitle && <p className="text-slate-600 dark:text-gray-400 text-base mb-10 max-w-2xl mx-auto">{data.subtitle}</p>}
          <div className="aspect-video w-full rounded-3xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-2xl bg-black">
            <iframe
              src={data.videoUrl || "https://www.youtube.com/embed/dQw4w9WgXcQ"}
              title={data.title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CONTENT & MEDIA SECTION
  // ───────────────────────────────────────────────────────────────────────────
  // ───────────────────────────────────────────────────────────────────────────
  // CONTENT MEDIA SPLIT (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'contentMedia') {
    const variant = data.designVariant || 'classic';
    const isImageLeft = data.layout === 'image-left';
    const bullets = data.bullets || [];
    const mediaSrc = data.mediaUrl || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1200&auto=format&fit=crop';
    const columns = Array.isArray(data.columns) ? data.columns : null;

    if (columns) {
      const columnCount = Math.max(2, columns.length);
      return (
        <section {...wrapperProps} className="py-10 bg-slate-50/50 dark:bg-bloom-dark/50 text-slate-900 dark:text-white">
          <div className="container mx-auto px-4 max-w-7xl">
            <div
              className="grid gap-4"
              style={{ gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))` }}
            >
              {columns.map((column, columnIndex) => (
                <div
                  key={column.id || columnIndex}
                  className="min-h-48 rounded-2xl border-2 border-dashed border-slate-300 dark:border-white/15 bg-white/50 dark:bg-white/[0.02] p-3"
                >
                  {(column.children || []).map((child) => (
                    <BlockRenderer key={child.id} block={child} previewMode={previewMode} />
                  ))}
                  {!previewMode && (
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onAddColumnItem?.(columnIndex);
                      }}
                      className="w-full min-h-28 rounded-xl border border-dashed border-bloom-primary/40 text-bloom-primary hover:bg-bloom-primary/[0.06] flex flex-col items-center justify-center gap-2 transition-colors"
                    >
                      <span className="w-8 h-8 rounded-full bg-bloom-primary/10 flex items-center justify-center">
                        <Plus size={16} />
                      </span>
                      <span className="text-[11px] font-bold">Add Element</span>
                    </button>
                  )}
                </div>
              ))}
              {!previewMode && (
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onAddColumn?.();
                  }}
                  className="min-h-48 rounded-2xl border-2 border-dashed border-bloom-primary/35 bg-bloom-primary/[0.03] text-bloom-primary hover:bg-bloom-primary/[0.07] flex flex-col items-center justify-center gap-2 transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-bloom-primary/10 flex items-center justify-center">
                    <Plus size={20} />
                  </span>
                  <span className="text-xs font-bold">Add Column</span>
                </button>
              )}
            </div>
          </div>
        </section>
      );
    }

    return (
      <section {...wrapperProps} className="py-20 bg-slate-50/50 dark:bg-bloom-dark/50 text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-7xl">
          <div
            className={`grid lg:grid-cols-2 gap-12 lg:gap-16 items-center ${isImageLeft ? 'lg:grid-flow-dense' : ''} ${
              variant === 'carded'
                ? 'bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-10 shadow-xl'
                : ''
            }`}
          >
            <div className={isImageLeft ? 'lg:col-start-2' : ''}>
              {data.badgeText && (
                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-4">
                  {data.badgeText}
                </span>
              )}
              <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-6 leading-tight">
                {data.title}
              </h2>
              {data.text && (
                <p className="text-slate-600 dark:text-gray-300 text-base sm:text-lg leading-relaxed mb-6">
                  {data.text}
                </p>
              )}

              {bullets.length > 0 && (
                <ul className={`mb-8 ${variant === 'minimal' ? 'space-y-3 border-l-2 border-bloom-primary/40 pl-4' : 'space-y-3'}`}>
                  {bullets.map((b, idx) => (
                    <li key={idx} className={`flex items-start gap-3 ${variant === 'carded' ? 'p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03]' : ''}`}>
                      {variant === 'floating' ? (
                        <span className="w-6 h-6 rounded-lg bg-bloom-primary text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 font-mono">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0 mt-0.5">
                          <Check size={12} strokeWidth={3} />
                        </div>
                      )}
                      <span className="text-sm sm:text-base text-slate-700 dark:text-gray-300 leading-normal">
                        {b}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {data.btnText && (
                <Link
                  to={data.btnUrl || '/contact'}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl font-bold text-white bg-bloom-primary hover:bg-bloom-primary/90 hover:shadow-lg hover:shadow-bloom-primary/25 transition-all duration-300"
                >
                  <span>{data.btnText}</span>
                  <ArrowRight size={16} />
                </Link>
              )}
            </div>

            <div className={isImageLeft ? 'lg:col-start-1' : ''}>
              <div className={`relative overflow-hidden shadow-2xl bg-slate-900 group ${
                variant === 'minimal' ? 'rounded-xl' : 'rounded-3xl border border-slate-200 dark:border-white/10'
              }`}>
                <img
                  src={mediaSrc}
                  alt={data.title}
                  className="w-full h-auto object-cover max-h-[480px] group-hover:scale-105 transition-transform duration-700"
                />
                {variant === 'floating' && data.badgeText && (
                  <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-xl bg-slate-900/85 text-white text-xs font-bold backdrop-blur-md border border-white/15">
                    {data.badgeText}
                  </div>
                )}
                {data.mediaCaption && (
                  <div className="p-4 bg-white/95 dark:bg-bloom-dark/95 border-t border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-gray-400">
                    {data.mediaCaption}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // BENEFITS SECTION (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'benefits') {
    const variant = data.designVariant || 'classic';
    const items = data.items || [];

    return (
      <section {...wrapperProps} className="py-20 bg-white dark:bg-bloom-dark text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="text-center max-w-3xl mx-auto mb-16">
            {data.badgeText && (
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-3">
                {data.badgeText}
              </span>
            )}
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-4">
              {data.title}
            </h2>
            {data.subtitle && (
              <p className="text-base sm:text-lg text-slate-600 dark:text-gray-400">
                {data.subtitle}
              </p>
            )}
          </div>

          {variant === 'horizontal' ? (
            <div className="space-y-5">
              {items.map((item, idx) => (
                <div key={item.id || idx} className="bg-slate-50 dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/10 rounded-2xl p-6 sm:p-8 grid md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-5 flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-bloom-primary/10 text-bloom-primary flex items-center justify-center shrink-0">
                      {renderIconAsset(item, '', 'Award')}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1.5">{item.title}</h3>
                      <p className="text-sm text-slate-600 dark:text-gray-400 leading-relaxed">{item.description}</p>
                    </div>
                  </div>
                  <div className="md:col-span-7 grid sm:grid-cols-2 gap-2.5">
                    {(item.points || []).map((pt, pIdx) => (
                      <div key={pIdx} className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-gray-300 bg-white dark:bg-white/[0.03] px-3 py-2 rounded-xl border border-slate-200/70 dark:border-white/5">
                        <Check size={14} className="text-emerald-500 shrink-0" />
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-8">
              {items.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className={`rounded-2xl p-8 transition-all duration-300 border ${
                    variant === 'elevated'
                      ? 'bg-white dark:bg-white/[0.05] border-slate-200 dark:border-white/15 shadow-xl border-t-4 border-t-bloom-primary'
                      : 'bg-slate-50 dark:bg-white/[0.04] border-slate-200/90 dark:border-white/10 hover:border-bloom-primary/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-6">
                    <div className="w-12 h-12 rounded-xl bg-bloom-primary/10 text-bloom-primary flex items-center justify-center">
                      {renderIconAsset(item, '', 'Award')}
                    </div>
                    {variant === 'numbered' && (
                      <span className="text-2xl font-black font-mono text-bloom-primary/40">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-gray-400 leading-relaxed mb-6">
                    {item.description}
                  </p>
                  {item.points && item.points.length > 0 && (
                    <ul className={`${variant === 'elevated' ? 'flex flex-wrap gap-2 pt-4 border-t border-slate-200/70 dark:border-white/5' : 'space-y-2 pt-4 border-t border-slate-200/70 dark:border-white/5'}`}>
                      {item.points.map((pt, pIdx) => (
                        <li
                          key={pIdx}
                          className={
                            variant === 'elevated'
                              ? 'inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-bloom-primary/10 text-bloom-primary'
                              : 'flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-gray-300'
                          }
                        >
                          <Check size={13} className={variant === 'elevated' ? 'text-bloom-primary shrink-0' : 'text-emerald-500 shrink-0'} />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // COMPARISON SECTION (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'comparison') {
    const variant = data.designVariant || 'classic';
    const leftItems = data.leftItems || [];
    const rightItems = data.rightItems || [];

    return (
      <section {...wrapperProps} className="py-20 bg-slate-50/70 dark:bg-bloom-dark/70 text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-3xl mx-auto mb-14">
            {data.badgeText && (
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-3">
                {data.badgeText}
              </span>
            )}
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">
              {data.title}
            </h2>
            {data.subtitle && (
              <p className="text-base text-slate-600 dark:text-gray-400">
                {data.subtitle}
              </p>
            )}
          </div>

          {variant === 'table' ? (
            <div className="bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden shadow-lg">
              <div className="grid grid-cols-2 border-b border-slate-200 dark:border-white/10">
                <div className="p-5 bg-rose-500/5 font-bold text-slate-900 dark:text-white">{data.leftTitle}</div>
                <div className="p-5 bg-bloom-primary/10 font-bold text-bloom-primary">{data.rightTitle}</div>
              </div>
              {Array.from({ length: Math.max(leftItems.length, rightItems.length) }).map((_, idx) => (
                <div key={idx} className={`grid grid-cols-2 border-b last:border-b-0 border-slate-100 dark:border-white/5 ${idx % 2 === 1 ? 'bg-slate-50/60 dark:bg-white/[0.01]' : ''}`}>
                  <div className="p-4 text-sm text-slate-600 dark:text-gray-400 flex items-start gap-2.5 border-r border-slate-100 dark:border-white/5">
                    {leftItems[idx] && <><span className="text-rose-500 font-bold">✕</span><span>{leftItems[idx]}</span></>}
                  </div>
                  <div className="p-4 text-sm font-medium text-slate-800 dark:text-gray-200 flex items-start gap-2.5">
                    {rightItems[idx] && <><span className="text-emerald-500 font-bold">✓</span><span>{rightItems[idx]}</span></>}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`grid md:grid-cols-2 gap-8 ${variant === 'minimal' ? 'md:divide-x divide-slate-200 dark:divide-white/10' : ''}`}>
              <div
                className={
                  variant === 'minimal'
                    ? 'p-4 sm:p-6'
                    : 'bg-white dark:bg-white/[0.03] border border-rose-500/20 rounded-3xl p-8 relative'
                }
              >
                <div className="text-xs font-bold uppercase tracking-wider text-rose-500 mb-2">Conventional</div>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">{data.leftTitle}</h3>
                {data.leftSubtitle && (
                  <p className="text-xs text-slate-500 dark:text-gray-400 mb-6">{data.leftSubtitle}</p>
                )}
                <ul className="space-y-4">
                  {leftItems.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-slate-600 dark:text-gray-400">
                      <span className="w-5 h-5 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                        ✕
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div
                className={
                  variant === 'minimal'
                    ? 'p-4 sm:p-6 md:pl-10'
                    : variant === 'elevated'
                      ? 'bg-slate-900 text-white border-2 border-bloom-primary rounded-3xl p-8 relative shadow-2xl shadow-bloom-primary/20 md:-translate-y-2'
                      : 'bg-gradient-to-b from-bloom-primary/10 to-bloom-blue/10 border-2 border-bloom-primary/40 rounded-3xl p-8 relative shadow-xl'
                }
              >
                <div className="text-xs font-bold uppercase tracking-wider text-bloom-primary dark:text-bloom-secondary mb-2 flex items-center justify-between">
                  <span>Optimized Solution</span>
                  <span className="bg-bloom-primary text-white text-[10px] px-2.5 py-0.5 rounded-full">Recommended</span>
                </div>
                <h3 className={`text-2xl font-bold mb-1 ${variant === 'elevated' ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                  {data.rightTitle}
                </h3>
                {data.rightSubtitle && (
                  <p className={`text-xs mb-6 font-medium ${variant === 'elevated' ? 'text-gray-300' : 'text-slate-600 dark:text-gray-300'}`}>
                    {data.rightSubtitle}
                  </p>
                )}
                <ul className="space-y-4">
                  {rightItems.map((item, idx) => (
                    <li key={idx} className={`flex items-start gap-3 text-sm font-medium ${variant === 'elevated' ? 'text-gray-100' : 'text-slate-800 dark:text-gray-200'}`}>
                      <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                        ✓
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // PROCESS STEPS SECTION (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'processSteps') {
    const variant = data.designVariant || 'classic';
    const steps = data.steps || [];
    const alignment = data.alignment || (
      block.justifyContent === 'center' ? 'center' :
      block.justifyContent === 'flex-end' ? 'right' :
      block.justifyContent === 'flex-start' ? 'left' : 'center'
    );
    const isCenter = alignment === 'center';
    const isRight = alignment === 'right';
    const headerAlignClass = isCenter ? 'text-center mx-auto' : isRight ? 'text-right ml-auto' : 'text-left';

    const gridCols = steps.length === 1
      ? 'max-w-md mx-auto grid-cols-1'
      : steps.length === 2
        ? 'max-w-3xl mx-auto sm:grid-cols-2'
        : steps.length === 3
          ? 'max-w-6xl mx-auto sm:grid-cols-2 lg:grid-cols-3'
          : 'sm:grid-cols-2 lg:grid-cols-4';

    const gapStyle = (block.gap || data.gap) ? { gap: `${block.gap || data.gap}px` } : undefined;

    return (
      <section {...wrapperProps} className="w-full py-20 bg-white dark:bg-bloom-dark text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className={`max-w-3xl mb-16 ${headerAlignClass}`}>
            {data.badgeText && (
              <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-3">
                {data.badgeText}
              </span>
            )}
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">
              {data.title}
            </h2>
            {data.subtitle && (
              <p className="text-base text-slate-600 dark:text-gray-400">
                {data.subtitle}
              </p>
            )}
          </div>

          {variant === 'timeline' ? (
            <div className={`grid ${gridCols} gap-8 relative`} style={gapStyle}>
              <div className="hidden lg:block absolute top-6 left-12 right-12 h-0.5 bg-bloom-primary/25" />
              {steps.map((step, idx) => (
                <div key={idx} className="relative text-center">
                  <div className="w-12 h-12 rounded-full bg-bloom-primary text-white font-extrabold font-mono text-sm flex items-center justify-center mx-auto mb-4 shadow-lg shadow-bloom-primary/30 relative z-10">
                    {step.icon || step.iconUrl ? renderIconAsset(step, 'text-white') : (step.stepNumber || String(idx + 1).padStart(2, '0'))}
                  </div>
                  {step.duration && (
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-bloom-primary/10 text-bloom-primary mb-2">
                      {step.duration}
                    </span>
                  )}
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{step.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-400 leading-relaxed">{step.description}</p>
                </div>
              ))}
            </div>
          ) : variant === 'vertical' ? (
            <div className="max-w-3xl mx-auto space-y-6 relative before:absolute before:left-6 before:top-4 before:bottom-4 before:w-0.5 before:bg-bloom-primary/25" style={gapStyle}>
              {steps.map((step, idx) => (
                <div key={idx} className="relative pl-16">
                  <div className="absolute left-0 top-1 w-12 h-12 rounded-2xl bg-bloom-primary text-white font-extrabold font-mono text-sm flex items-center justify-center shadow-md">
                    {step.icon || step.iconUrl ? renderIconAsset(step, 'text-white') : (step.stepNumber || String(idx + 1).padStart(2, '0'))}
                  </div>
                  <div className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl p-5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">{step.title}</h3>
                      {step.duration && (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-bloom-primary/10 text-bloom-primary">{step.duration}</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-gray-400 leading-relaxed">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : variant === 'minimal' ? (
            <div className={`grid ${gridCols} gap-8`} style={gapStyle}>
              {steps.map((step, idx) => (
                <div key={idx} className="relative pt-8">
                  <span className="absolute top-0 left-0 text-6xl font-black font-mono text-slate-200/80 dark:text-white/10 select-none leading-none">
                    {step.stepNumber || String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="relative z-10">
                    {step.duration && <span className="text-[11px] font-bold text-bloom-primary uppercase tracking-wider">{step.duration}</span>}
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-1 mb-2">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-400 leading-relaxed">{step.description}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className={`grid ${gridCols} gap-6 relative`} style={gapStyle}>
              {steps.map((step, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 rounded-2xl p-7 relative hover:border-bloom-primary/40 transition-all duration-300 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      {step.icon || step.iconUrl ? (
                        <div className="text-bloom-primary">
                          {renderIconAsset(step)}
                        </div>
                      ) : (
                        <span className="text-3xl font-extrabold text-bloom-primary/40 dark:text-bloom-primary/60 font-mono">
                          {step.stepNumber}
                        </span>
                      )}
                      {step.duration && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-white/10 text-slate-700 dark:text-gray-300">
                          {step.duration}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                      {step.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-400 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // FAQ ACCORDION SECTION
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'faq') {
    return <FaqAccordionBlock data={data} wrapperProps={wrapperProps} />;
  }

  // ───────────────────────────────────────────────────────────────────────────
  // TESTIMONIAL QUOTE SECTION (4 Designs)
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'testimonial') {
    const variant = data.designVariant || 'classic';
    const stars = (
      <div className="flex gap-1 text-amber-400">
        {[...Array(data.rating || 5)].map((_, i) => (
          <Star key={i} size={18} fill="currentColor" />
        ))}
      </div>
    );

    if (variant === 'split') {
      return (
        <section {...wrapperProps} className="py-20 bg-slate-50/60 dark:bg-bloom-dark/60 text-slate-900 dark:text-white transition-colors duration-300">
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 rounded-3xl p-8 sm:p-10 shadow-xl grid md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-4 flex flex-col items-center text-center">
                {data.avatarUrl && (
                  <img src={data.avatarUrl} alt={data.authorName} className="w-28 h-28 rounded-2xl object-cover border-2 border-bloom-primary shadow-lg mb-4" />
                )}
                <div className="font-bold text-base text-slate-900 dark:text-white">{data.authorName}</div>
                <div className="text-xs text-slate-500 dark:text-gray-400">{data.authorRole}{data.company ? ` • ${data.company}` : ''}</div>
                {data.verifiedDeal && <div className="text-[11px] font-semibold text-emerald-500 mt-1">✓ {data.verifiedDeal}</div>}
              </div>
              <div className="md:col-span-8">
                <div className="mb-4">{stars}</div>
                <blockquote className="text-lg sm:text-xl font-medium text-slate-800 dark:text-gray-100 leading-relaxed italic">
                  "{data.quote}"
                </blockquote>
              </div>
            </div>
          </div>
        </section>
      );
    }

    if (variant === 'minimal') {
      return (
        <section {...wrapperProps} className="py-20 bg-white dark:bg-bloom-dark text-slate-900 dark:text-white transition-colors duration-300">
          <div className="container mx-auto px-4 max-w-4xl text-center">
            <div className="text-5xl font-serif text-bloom-primary/40 leading-none mb-4">"</div>
            <blockquote className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white leading-snug mb-8">
              {data.quote}
            </blockquote>
            <div className="w-16 h-0.5 bg-bloom-primary/40 mx-auto mb-6" />
            <div className="font-bold text-base text-slate-900 dark:text-white">{data.authorName}</div>
            <div className="text-xs text-slate-500 dark:text-gray-400">{data.authorRole}{data.company ? ` • ${data.company}` : ''}</div>
          </div>
        </section>
      );
    }

    if (variant === 'gradient') {
      return (
        <section {...wrapperProps} className="py-20 bg-slate-50/60 dark:bg-bloom-dark/60 transition-colors duration-300">
          <div className="container mx-auto px-4 max-w-4xl">
            <div className="bg-gradient-to-br from-slate-900 via-bloom-dark to-bloom-primary/40 text-white rounded-3xl p-8 sm:p-12 shadow-2xl border border-bloom-primary/30 text-center">
              <div className="flex justify-center mb-5">{stars}</div>
              <blockquote className="text-xl sm:text-2xl font-medium text-white leading-relaxed mb-8 italic">
                "{data.quote}"
              </blockquote>
              <div className="flex items-center justify-center gap-4">
                {data.avatarUrl && (
                  <img src={data.avatarUrl} alt={data.authorName} className="w-14 h-14 rounded-full object-cover border-2 border-white/50" />
                )}
                <div className="text-left">
                  <div className="font-bold text-base text-white">{data.authorName}</div>
                  <div className="text-xs text-gray-300">{data.authorRole}{data.company ? ` • ${data.company}` : ''}</div>
                  {data.verifiedDeal && <div className="text-[11px] font-semibold text-emerald-400 mt-0.5">✓ {data.verifiedDeal}</div>}
                </div>
              </div>
            </div>
          </div>
        </section>
      );
    }

    return (
      <section {...wrapperProps} className="py-20 bg-slate-50/60 dark:bg-bloom-dark/60 text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 rounded-3xl p-8 sm:p-12 shadow-xl relative overflow-hidden text-center">
            <div className="flex justify-center mb-6">{stars}</div>

            <blockquote className="text-xl sm:text-2xl font-medium text-slate-800 dark:text-gray-100 leading-relaxed mb-8 italic">
              "{data.quote}"
            </blockquote>

            <div className="flex items-center justify-center gap-4">
              {data.avatarUrl && (
                <img
                  src={data.avatarUrl}
                  alt={data.authorName}
                  className="w-14 h-14 rounded-full object-cover border-2 border-bloom-primary"
                />
              )}
              <div className="text-left">
                <div className="font-bold text-base text-slate-900 dark:text-white">
                  {data.authorName}
                </div>
                <div className="text-xs text-slate-500 dark:text-gray-400">
                  {data.authorRole}{data.company ? ` • ${data.company}` : ''}
                </div>
                {data.verifiedDeal && (
                  <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                    ✓ {data.verifiedDeal}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // CTA BANNER SECTION
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'cta') {
    return (
      <section {...wrapperProps} className="py-20 bg-white dark:bg-bloom-dark text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="relative rounded-3xl p-10 sm:p-16 overflow-hidden bg-gradient-to-r from-bloom-primary via-indigo-600 to-bloom-blue shadow-2xl text-center">
            <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative z-10 max-w-3xl mx-auto">
              {data.badgeText && (
                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-white/20 text-white border border-white/30 mb-4 backdrop-blur-md">
                  {data.badgeText}
                </span>
              )}
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white mb-6 leading-tight">
                {data.title}
              </h2>
              {data.description && (
                <p className="text-base sm:text-lg text-white/90 leading-relaxed mb-10 max-w-2xl mx-auto">
                  {data.description}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-4">
                {data.primaryBtnText && (
                  data.primaryBtnUrl?.startsWith('http') ? (
                    <a
                      href={data.primaryBtnUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-8 py-4 rounded-xl font-bold text-slate-900 bg-white hover:bg-slate-100 hover:scale-105 active:scale-95 transition-all duration-300 shadow-xl flex items-center gap-2"
                    >
                      <span>{data.primaryBtnText}</span>
                      <ArrowRight size={18} />
                    </a>
                  ) : (
                    <Link
                      to={data.primaryBtnUrl || '/contact'}
                      className="px-8 py-4 rounded-xl font-bold text-slate-900 bg-white hover:bg-slate-100 hover:scale-105 active:scale-95 transition-all duration-300 shadow-xl flex items-center gap-2"
                    >
                      <span>{data.primaryBtnText}</span>
                      <ArrowRight size={18} />
                    </Link>
                  )
                )}

                {data.secondaryBtnText && (
                  <Link
                    to={data.secondaryBtnUrl || '/contact'}
                    className="px-8 py-4 rounded-xl font-bold text-white bg-white/10 border border-white/20 hover:bg-white/20 transition-all duration-300"
                  >
                    <span>{data.secondaryBtnText}</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ───────────────────────────────────────────────────────────────────────────
  // EMBED CODE / RAW HTML
  // ───────────────────────────────────────────────────────────────────────────
  if (type === 'embed') {
    return (
      <section {...wrapperProps} className="py-16 bg-white dark:bg-bloom-dark text-slate-900 dark:text-white transition-colors duration-300">
        <div className="container mx-auto px-4 max-w-4xl">
          {data.title && (
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">{data.title}</h2>
              {data.subtitle && <p className="text-sm text-slate-600 dark:text-gray-400">{data.subtitle}</p>}
            </div>
          )}
          <div className="w-full overflow-hidden" dangerouslySetInnerHTML={{ __html: data.htmlCode || '' }} />
        </div>
      </section>
    );
  }

  return (
    <div {...wrapperProps} className="p-8 text-center text-sm text-gray-500 bg-slate-100 dark:bg-white/5 rounded-2xl m-4 border border-dashed border-gray-400">
      Unknown block type: {type}
    </div>
  );
  };

  const animClass = data.animation && data.animation !== 'none' ? `cms-anim-${data.animation}` : '';
  const hoverClass = data.hoverEffect && data.hoverEffect !== 'none' ? `cms-hover-${data.hoverEffect}` : '';

  const blockAlignMargin =
    data.maxWidth && data.maxWidth !== '100%'
      ? data.blockAlign === 'left'
        ? { marginRight: 'auto', marginLeft: 0 }
        : data.blockAlign === 'right'
          ? { marginLeft: 'auto', marginRight: 0 }
          : { marginLeft: 'auto', marginRight: 'auto' }
      : {};

  const offsetTransform =
    data.offsetX || data.offsetY
      ? `translate(${Number(data.offsetX || 0)}px, ${Number(data.offsetY || 0)}px)`
      : undefined;

  const bgGradientValue = data.bgGradientEnabled
    ? `linear-gradient(${data.bgGradientDir || '135deg'}, ${data.bgGradientFrom || '#5D5CDE'}, ${data.bgGradientTo || '#3B82F6'})`
    : null;

  const textGradientValue = data.textGradientEnabled
    ? `linear-gradient(${data.textGradientDir || 'to right'}, ${data.textGradientFrom || '#5D5CDE'}, ${data.textGradientTo || '#38BDF8'})`
    : null;

  const combinedBgImage =
    bgGradientValue && data.bgImage
      ? `${bgGradientValue}, url(${data.bgImage})`
      : bgGradientValue || (data.bgImage ? `url(${data.bgImage})` : undefined);

  const containerStyle = {
    backgroundColor: data.bgColor || undefined,
    backgroundImage: combinedBgImage,
    backgroundSize: data.bgImage ? (data.bgSize || 'cover') : undefined,
    backgroundPosition: data.bgImage ? (data.bgPosition || 'center') : undefined,
    backgroundRepeat: data.bgImage ? 'no-repeat' : undefined,
    maxWidth: data.maxWidth || undefined,
    paddingTop: data.paddingY !== undefined && data.paddingY !== '' ? data.paddingY : undefined,
    paddingBottom: data.paddingY !== undefined && data.paddingY !== '' ? data.paddingY : undefined,
    paddingLeft: data.paddingX !== undefined && data.paddingX !== '' ? data.paddingX : undefined,
    paddingRight: data.paddingX !== undefined && data.paddingX !== '' ? data.paddingX : undefined,
    borderRadius: data.borderRadius !== undefined && data.borderRadius !== '' ? data.borderRadius : undefined,
    zoom: data.textScale && data.textScale !== '1' ? Number(data.textScale) : undefined,
    transform: offsetTransform,
    ...blockAlignMargin,
    '--cms-text-color': data.textColor || undefined,
    '--cms-text-gradient': textGradientValue || undefined,
    '--cms-font-family': data.fontFamily || undefined,
    '--cms-font-weight': data.fontWeight || undefined,
    '--cms-text-align': data.textAlign || undefined,
    '--cms-anim-duration': data.animationDuration || '0.6s',
  };

  return (
    <div
      className={`cms-block-styled relative overflow-hidden ${animClass} ${hoverClass}`}
      style={containerStyle}
      data-has-text-color={!data.textGradientEnabled && data.textColor ? 'true' : undefined}
      data-has-text-gradient={data.textGradientEnabled ? 'true' : undefined}
      data-has-font={data.fontFamily ? 'true' : undefined}
      data-has-weight={data.fontWeight ? 'true' : undefined}
      data-has-align={data.textAlign ? 'true' : undefined}
    >
      {data.bgImage && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundColor: data.bgColor || '#000000',
            opacity: (data.bgOverlayOpacity !== undefined ? Number(data.bgOverlayOpacity) : 40) / 100
          }}
        />
      )}
      <div className="relative z-10">
        {renderBlockContent()}
      </div>
    </div>
  );
};

const FaqAccordionBlock = ({ data, wrapperProps = {} }) => {
  const [openIndex, setOpenIndex] = useState(0);
  const toggle = (idx) => setOpenIndex((prev) => (prev === idx ? null : idx));
  const variant = data.designVariant || 'classic';
  const items = data.items || [];

  return (
    <section {...wrapperProps} className="py-20 bg-slate-50/70 dark:bg-bloom-dark/70 text-slate-900 dark:text-white transition-colors duration-300">
      <div className={`container mx-auto px-4 ${variant === 'twoColumn' ? 'max-w-6xl' : 'max-w-4xl'}`}>
        <div className="text-center max-w-2xl mx-auto mb-14">
          {data.badgeText && (
            <span className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-bloom-primary/10 text-bloom-primary border border-bloom-primary/20 mb-3">
              {data.badgeText}
            </span>
          )}
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">{data.title}</h2>
          {data.subtitle && <p className="text-base text-slate-600 dark:text-gray-400">{data.subtitle}</p>}
        </div>

        {variant === 'twoColumn' ? (
          <div className="grid md:grid-cols-2 gap-6">
            {items.map((faq, idx) => (
              <div key={faq.id || idx} className="bg-white dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/10 rounded-2xl p-6 shadow-sm">
                <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white mb-2.5">{faq.question}</h3>
                <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className={variant === 'minimal' ? 'divide-y divide-slate-200 dark:divide-white/10 border-y border-slate-200 dark:border-white/10' : 'space-y-4'}>
            {items.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={faq.id || idx}
                  className={
                    variant === 'minimal'
                      ? 'transition-all duration-300'
                      : 'bg-white dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/10 rounded-2xl overflow-hidden transition-all duration-300 shadow-sm'
                  }
                >
                  <button
                    type="button"
                    onClick={() => toggle(idx)}
                    className={`w-full text-left font-bold text-base sm:text-lg flex items-center justify-between gap-4 text-slate-900 dark:text-white hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors ${
                      variant === 'minimal' ? 'py-5 px-2' : 'p-6'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {variant === 'numbered' && (
                        <span className="text-sm font-black font-mono text-bloom-primary">
                          Q{idx + 1}.
                        </span>
                      )}
                      <span>{faq.question}</span>
                    </span>
                    <ChevronDown
                      size={20}
                      className={`transition-transform duration-300 shrink-0 text-slate-400 dark:text-gray-400 ${isOpen ? 'rotate-180 text-bloom-primary' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      className={`text-sm sm:text-base text-slate-600 dark:text-gray-300 leading-relaxed ${
                        variant === 'minimal'
                          ? 'pb-5 px-2'
                          : 'px-6 pb-6 border-t border-slate-100 dark:border-white/5 pt-4'
                      }`}
                    >
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default BlockRenderer;
