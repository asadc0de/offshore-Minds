import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Globe2,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import CountUp from '../common/CountUp';

const HERO_PILLARS = [
  {
    id: 'dna',
    label: 'Our DNA',
    icon: Users,
    badge: 'INSTITUTIONAL KPO',
    title: 'Built by Analysts, CPAs & Asset Specialists',
    description:
      'Every pod combines top-tier finance, accounting, and CRE graduates trained on U.S. institutional standards — ready to plug directly into your deal flow.',
    highlights: [
      'CPAs, CFAs, MBAs & Real Estate Analysts',
      'Fluent in Argus, Yardi, CoStar, RealPage & QuickBooks',
      'Multi-tier quality review before every delivery',
    ],
    footerLabel: 'Dedicated Pod Model',
    footerValue: '100% Client-Aligned',
  },
  {
    id: 'hubs',
    label: 'Global Hubs',
    icon: Globe2,
    badge: 'DUAL-CONTINENT OPS',
    title: 'New York Strategy Meets New Delhi Execution',
    description:
      'Our dual-office footprint bridges U.S. market expectations with round-the-clock analytical horsepower — turning overnight models and books around by morning.',
    isLiveHub: true,
    footerLabel: 'Turnaround Advantage',
    footerValue: 'Overnight Delivery',
  },
  {
    id: 'standards',
    label: 'Standards',
    icon: ShieldCheck,
    badge: 'ENTERPRISE GOVERNANCE',
    title: 'Security, Confidentiality & Zero Friction',
    description:
      'We operate inside your environment with strict access controls, documented SOPs, and direct Slack, Teams, or email integration.',
    highlights: [
      'Strict NDA & role-based data access protocols',
      'Standardized underwriting & close checklists',
      'Direct communication with your dedicated pod lead',
    ],
    footerLabel: 'Client Retention',
    footerValue: 'Long-Term Partnerships',
  },
];

const formatZoneTime = (timeZone) => {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return '--:--';
  }
};

const AboutHero = () => {
  const [activePillar, setActivePillar] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 50, y: 40 });
  const [hubTimes, setHubTimes] = useState(() => ({
    ny: formatZoneTime('America/New_York'),
    del: formatZoneTime('Asia/Kolkata'),
  }));

  useEffect(() => {
    const id = setInterval(() => {
      setHubTimes({
        ny: formatZoneTime('America/New_York'),
        del: formatZoneTime('Asia/Kolkata'),
      });
    }, 30000);
    return () => clearInterval(id);
  }, []);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    setMousePos({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
    });
  };

  const currentPillar = HERO_PILLARS[activePillar];

  return (
    <section
      onMouseMove={handleMouseMove}
      className="relative pt-28 pb-20 lg:pt-36 lg:pb-24 overflow-hidden bg-bloom-dark transition-colors duration-300 border-b border-slate-200/80 dark:border-white/10"
    >
      {/* Interactive Cursor Spotlight & Ambient Grid */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(620px circle at ${mousePos.x}% ${mousePos.y}%, rgba(93, 92, 222, 0.14), transparent 55%)`,
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      <div className="container mx-auto px-4 max-w-6xl relative z-10">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Story, CTAs & Live Metrics */}
          <div className="lg:col-span-6 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-bloom-primary/10 dark:bg-bloom-primary/20 border border-bloom-primary/25 text-bloom-primary dark:text-bloom-secondary text-xs font-mono font-bold uppercase tracking-widest"
            >
              <Sparkles size={13} />
              <span>Global KPO Partner · US &amp; India</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05 }}
              className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-900 dark:text-white tracking-tight leading-[1.08]"
            >
              About{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-bloom-primary via-bloom-blue to-cyan-500">
                Offshore Minds
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="text-base sm:text-lg text-slate-600 dark:text-bloom-text-muted leading-relaxed max-w-xl"
            >
              The KPO partner that ambitious businesses worldwide trust to deliver. We embed
              dedicated real estate, accounting, and analytics specialists directly into your
              operations.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.15 }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-semibold text-sm shadow-lg shadow-bloom-primary/25 hover:opacity-95 hover:-translate-y-0.5 transition-all"
              >
                <span>Work With Us</span>
                <ArrowRight size={15} />
              </Link>
              <a
                href="#who-we-are"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white dark:bg-white/[0.05] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white font-semibold text-sm hover:border-bloom-primary/50 transition-all shadow-sm"
              >
                <span>Explore Our Story</span>
              </a>
            </motion.div>

            {/* Quick Animated Stats */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.2 }}
              className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200/80 dark:border-white/10"
            >
              <div>
                <div className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  <CountUp end={4} suffix="+" duration={1800} />
                </div>
                <div className="text-xs text-slate-500 dark:text-bloom-text-muted mt-0.5">
                  Yrs Avg. Experience
                </div>
              </div>
              <div>
                <div className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  <CountUp end={9} suffix="" duration={1800} />
                </div>
                <div className="text-xs text-slate-500 dark:text-bloom-text-muted mt-0.5">
                  Core Verticals
                </div>
              </div>
              <div>
                <div className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  24/5
                </div>
                <div className="text-xs text-slate-500 dark:text-bloom-text-muted mt-0.5">
                  US–India Coverage
                </div>
              </div>
            </motion.div>
          </div>

          {/* Right Column: Interactive Pillar & Global Operations Explorer */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="lg:col-span-6"
          >
            <div className="relative rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-bloom-card/90 backdrop-blur-xl p-6 sm:p-8 shadow-xl shadow-bloom-primary/[0.06]">
              {/* Interactive Pillar Tabs */}
              <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 mb-6">
                {HERO_PILLARS.map((pillar, idx) => {
                  const Icon = pillar.icon;
                  const isActive = activePillar === idx;
                  return (
                    <button
                      key={pillar.id}
                      type="button"
                      onClick={() => setActivePillar(idx)}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-bloom-primary to-bloom-blue text-white shadow-md shadow-bloom-primary/20'
                          : 'text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <Icon size={14} className="shrink-0" />
                      <span className="truncate">{pillar.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Animated Content Area */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentPillar.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5 min-h-[275px] flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary">
                        {currentPillar.badge}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Active
                      </span>
                    </div>

                    <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug">
                      {currentPillar.title}
                    </h2>

                    <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                      {currentPillar.description}
                    </p>

                    {currentPillar.isLiveHub ? (
                      <div className="grid sm:grid-cols-2 gap-3 pt-1">
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                            <span className="inline-flex items-center gap-1.5">
                              <Building2 size={13} className="text-bloom-primary" />
                              New York HQ
                            </span>
                            <span className="font-mono text-[11px] text-bloom-primary dark:text-bloom-secondary">
                              {hubTimes.ny}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-gray-400">
                            205 W 37th St, Fl 8, New York, NY
                          </p>
                        </div>

                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                            <span className="inline-flex items-center gap-1.5">
                              <Clock size={13} className="text-bloom-blue" />
                              New Delhi Hub
                            </span>
                            <span className="font-mono text-[11px] text-bloom-primary dark:text-bloom-secondary">
                              {hubTimes.del}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-gray-400">
                            H-41 Lal Market, Vikas Puri, Delhi
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2 pt-1">
                        {currentPillar.highlights.map((item) => (
                          <div
                            key={item}
                            className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-gray-200 bg-slate-50 dark:bg-white/[0.04] px-3.5 py-2.5 rounded-xl border border-slate-200/70 dark:border-white/10"
                          >
                            <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-gray-400 font-medium">
                      <Zap size={13} className="text-bloom-primary" />
                      {currentPillar.footerLabel}
                    </span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">
                      {currentPillar.footerValue}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </a>
        </div>
      </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default AboutHero;
