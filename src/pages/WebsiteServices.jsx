import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Plus,
  Minus,
  Globe,
  Zap,
  Layers,
  Code2,
  Bot,
  Gauge,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import SEO from '../components/SEO';

const SHOWCASE_TABS = [
  {
    id: 'corporate',
    label: 'Brand & Corporate',
    url: 'offshoreminds.com/services/website-services/brand',
    headline: 'Institutional clarity, shipped in days.',
    metric: '0.4s FCP',
    stack: 'React · Tailwind · Headless CMS',
    accent: 'from-slate-900 to-bloom-blue dark:from-white dark:to-bloom-secondary',
    previewBg: 'from-bloom-primary/10 via-transparent to-bloom-blue/10',
  },
  {
    id: 'saas',
    label: 'Web Apps & Portals',
    url: 'offshoreminds.com/services/website-services/apps',
    headline: 'Real-time client portals & dashboards.',
    metric: '99.9% Uptime',
    stack: 'React · Firebase · REST / GraphQL',
    accent: 'from-bloom-primary to-bloom-blue',
    previewBg: 'from-bloom-blue/10 via-transparent to-bloom-primary/10',
  },
  {
    id: 'landing',
    label: 'Launch & Conversion',
    url: 'offshoreminds.com/services/website-services/launch',
    headline: 'High-velocity pages built for ad ROI.',
    metric: '100 SEO Score',
    stack: 'Motion · Schema · Edge CDN',
    accent: 'from-bloom-primary via-bloom-secondary to-bloom-blue',
    previewBg: 'from-bloom-primary/10 via-transparent to-emerald-500/10',
  },
];

const PROCESS_PHASES = [
  {
    num: '01',
    day: 'Day 1',
    title: 'Architecture & AI Blueprint',
    summary:
      'We translate your business goals into a clean sitemap, conversion hierarchy, and technical spec using AI-assisted discovery, eliminating weeks of back-and-forth.',
    deliverables: ['Information architecture', 'Conversion copy structure', 'Technical stack plan'],
  },
  {
    num: '02',
    day: 'Day 2–3',
    title: 'Bespoke Design System',
    summary:
      'Our designers craft a cohesive visual language, typography, spacing, light & dark surfaces, and interactive states, tailored to your brand, never a cookie-cutter template.',
    deliverables: ['Interactive Figma/live prototype', 'Responsive mobile layouts', 'Brand-matched UI tokens'],
  },
  {
    num: '03',
    day: 'Day 4–7',
    title: 'AI-Accelerated Engineering',
    summary:
      'Senior frontend & full-stack engineers pair AI velocity with hand-reviewed React, Tailwind, and cloud code so every animation and API call feels effortless.',
    deliverables: ['Clean component codebase', 'CMS & admin controls', 'CRM, forms & AI integrations'],
  },
  {
    num: '04',
    day: 'Launch',
    title: 'Speed Audit & Deployment',
    summary:
      'Before going live, every page passes strict Core Web Vitals, accessibility, and technical SEO checks, then deploys globally on edge infrastructure.',
    deliverables: ['99+ Lighthouse performance', 'Meta, OG & schema markup', 'Analytics & post-launch care'],
  },
];

const PACKAGES = [
  {
    name: 'Starter',
    timeline: '3–5 Days',
    tagline: 'Focused landing page or 3-page brand presence.',
    items: [
      'Up to 3 custom responsive pages',
      'Bespoke light & dark UI design',
      '95+ Core Web Vitals optimization',
      'Lead capture & WhatsApp integration',
      'On-page SEO & OpenGraph setup',
    ],
  },
  {
    name: 'Growth',
    timeline: '7–10 Days',
    tagline: 'Complete multi-page site with CMS & motion.',
    featured: true,
    items: [
      'Up to 8 custom interactive pages',
      'Visual CMS & Admin Dashboard',
      'Framer Motion micro-interactions',
      'Technical SEO & structured schema',
      '99+ Lighthouse speed tuning',
      '30 days priority post-launch support',
    ],
  },
  {
    name: 'Platform',
    timeline: '2–4 Weeks',
    tagline: 'Custom web apps, client portals & AI workflows.',
    items: [
      'Unlimited pages & custom flows',
      'Authentication, roles & live database',
      'Custom AI assistant & automation',
      'Stripe / CRM / third-party APIs',
      'Dedicated engineering & QA pod',
    ],
  },
];

const FAQS = [
  {
    q: 'How do you deliver so fast without looking like an AI template?',
    a: 'AI accelerates our wireframing, scaffolding, and repetitive code, never our visual taste. Every layout, typographic scale, and interaction is directed and refined by senior designers and React engineers.',
  },
  {
    q: 'Will we be able to update content and pages ourselves?',
    a: 'Yes. Growth and Platform builds include a clean Admin & Visual CMS so your team can edit copy, swap media, publish articles, or launch site-wide announcements in seconds.',
  },
  {
    q: 'What tech stack do you build with?',
    a: 'We build primarily on React, Next.js, Tailwind CSS, Framer Motion, and Firebase/Node cloud backends, giving you instant page transitions, zero plugin bloat, and effortless scalability.',
  },
  {
    q: 'Can you rebuild or speed up an existing slow website?',
    a: 'Yes. We can migrate your existing content and SEO equity into a modern, sub-second React architecture without losing rankings.',
  },
];

const WebsiteServices = () => {
  const [activeTab, setActiveTab] = useState('corporate');
  const [activePhase, setActivePhase] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  const currentShowcase = SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0];

  return (
    <div className="bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
      <SEO
        title="Website Services - AI-Accelerated Web Engineering"
        description="Bespoke, sub-second websites and web platforms engineered with AI speed and senior human craft."
        path="/services/website-services"
        keywords="website services, AI web development, fast websites, modern web design, React agency, landing pages"
      />

      {/* ── EDITORIAL HERO ────────────────────────────────────────────────── */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 border-b border-slate-200/80 dark:border-white/10 overflow-hidden">
        {/* Subtle Architectural Grid + Brand Ambient Glow */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.3] dark:opacity-[0.12]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(93,92,222,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(93,92,222,0.16) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage: 'radial-gradient(ellipse 80% 60% at 50% 20%, #000 40%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 20%, #000 40%, transparent 100%)',
          }}
        />
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[680px] h-[340px] rounded-full bg-bloom-primary/10 dark:bg-bloom-primary/20 blur-[120px]" />

        <div className="container mx-auto px-4 relative z-10 max-w-6xl">
          <div className="max-w-4xl mx-auto text-center space-y-7">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-bloom-primary/25 dark:border-white/15 bg-white/80 dark:bg-white/5 backdrop-blur-sm text-xs font-semibold text-bloom-primary dark:text-bloom-secondary shadow-sm"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Web Engineering Studio</span>
              <span className="text-slate-300 dark:text-white/20">·</span>
              <span className="text-slate-800 dark:text-white">AI-Accelerated</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06 }}
              className="font-heading text-4xl sm:text-6xl lg:text-[66px] font-bold tracking-[-0.03em] leading-[1.06] text-slate-900 dark:text-white"
            >
              Websites built at AI speed,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-bloom-primary to-bloom-blue dark:from-bloom-secondary dark:to-bloom-blue">
                crafted to feel unmistakable.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="text-base sm:text-xl text-slate-600 dark:text-bloom-text-muted max-w-2xl mx-auto leading-relaxed font-normal"
            >
              We pair AI-assisted engineering with senior UI/UX direction to ship sub-second business websites, landing pages, and custom web apps in days, not quarters.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2"
            >
              <Link
                to="/contact"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-semibold text-sm hover:opacity-95 hover:-translate-y-0.5 transition-all shadow-lg shadow-bloom-primary/25"
              >
                <span>Start a Project</span>
                <ArrowRight size={15} />
              </Link>
              <a
                href="#capabilities"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 text-slate-800 dark:text-white font-semibold text-sm hover:border-bloom-primary/40 hover:bg-slate-50 dark:hover:bg-white/10 transition-all"
              >
                <span>Explore Capabilities</span>
              </a>
            </motion.div>
          </div>

          {/* ── INTERACTIVE STUDIO SHOWCASE FRAME ─────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="mt-16 max-w-5xl mx-auto"
          >
            {/* Switcher Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
              {SHOWCASE_TABS.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      active
                        ? 'bg-bloom-primary text-white shadow-md shadow-bloom-primary/25'
                        : 'text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-white bg-white dark:bg-white/5 border border-slate-200/80 dark:border-white/10'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Minimal Browser Frame */}
            <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-bloom-card/80 backdrop-blur-xl p-2 sm:p-3 shadow-2xl shadow-bloom-primary/[0.08] dark:shadow-black/50">
              <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-bloom-dark overflow-hidden">
                {/* Browser Chrome */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-white/20" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-white/20" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-white/20" />
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 dark:text-bloom-text-muted">
                    {currentShowcase.url}
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {currentShowcase.metric}
                  </span>
                </div>

                {/* Live Interactive Canvas */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentShowcase.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className={`relative p-6 sm:p-10 bg-gradient-to-br ${currentShowcase.previewBg}`}
                  >
                    <div className="grid md:grid-cols-12 gap-8 items-center">
                      <div className="md:col-span-7 space-y-4 text-left">
                        <span className="inline-block text-[11px] font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary">
                          {currentShowcase.stack}
                        </span>
                        <h3
                          className={`font-heading text-2xl sm:text-3xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r ${currentShowcase.accent}`}
                        >
                          {currentShowcase.headline}
                        </h3>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {['Responsive', 'Light & Dark', '99+ Speed', 'SEO Schema'].map((pill) => (
                            <span
                              key={pill}
                              className="px-3 py-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-white/5 text-[11px] font-medium text-slate-600 dark:text-gray-300"
                            >
                              {pill}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Mini UI Wireframe Blocks */}
                      <div className="md:col-span-5 grid grid-cols-2 gap-3">
                        <div className="col-span-2 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-white/5 p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-bloom-text-muted">
                              Delivery Speed
                            </span>
                            <span className="text-xs font-mono font-bold text-bloom-primary dark:text-bloom-secondary">
                              5–10 Days
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                            <div className="h-full w-[92%] rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue" />
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-white/5 p-3.5">
                          <div className="text-[10px] font-mono text-slate-400">PROTOTYPE</div>
                          <div className="text-lg font-bold mt-0.5 text-slate-900 dark:text-white">48 hrs</div>
                        </div>
                        <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-white/5 p-3.5">
                          <div className="text-[10px] font-mono text-slate-400">LIGHTHOUSE</div>
                          <div className="text-lg font-bold mt-0.5 text-emerald-600 dark:text-emerald-400">
                            99 / 100
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── BENTO CAPABILITIES GRID ───────────────────────────────────────── */}
      <section id="capabilities" className="py-24 lg:py-32">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-xl">
              <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                Capabilities
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight">
                Everything required to launch, convert, and scale online.
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-bloom-text-muted max-w-sm">
              No bloated templates or slow page builders, just clean, purpose-built web architecture.
            </p>
          </div>

          {/* Asymmetric Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-5">
            {/* Card 1: Large Featured (7 cols) */}
            <div className="md:col-span-6 lg:col-span-7 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] p-7 sm:p-8 flex flex-col justify-between hover:border-bloom-primary/40 transition-colors shadow-sm">
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-xl bg-bloom-primary/10 dark:bg-bloom-primary/20 text-bloom-primary dark:text-bloom-secondary flex items-center justify-center">
                  <Globe size={20} />
                </div>
                <h3 className="font-heading text-2xl font-bold tracking-tight">
                  AI-Accelerated Brand & Corporate Websites
                </h3>
                <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed max-w-lg">
                  Editorial layouts, crisp typography, and custom light & dark themes engineered to position your company as the category leader, shipped in days.
                </p>
              </div>
              <div className="mt-8 pt-5 border-t border-slate-100 dark:border-white/10 flex flex-wrap gap-2">
                {['Custom UI/UX', 'Visual CMS', 'Responsive Mobile', 'Multi-page Architecture'].map((t) => (
                  <span
                    key={t}
                    className="px-3 py-1 rounded-full bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-xs font-medium text-slate-600 dark:text-gray-300"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* Card 2: Speed & Core Web Vitals (5 cols) */}
            <div className="md:col-span-6 lg:col-span-5 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] p-7 sm:p-8 flex flex-col justify-between hover:border-bloom-primary/40 transition-colors shadow-sm">
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Gauge size={20} />
                </div>
                <h3 className="font-heading text-xl font-bold tracking-tight">
                  Sub-Second Speed & SEO
                </h3>
                <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                  Clean React bundles, optimized media, and structured schema metadata built for 99+ Core Web Vitals.
                </p>
              </div>
              <div className="mt-7 grid grid-cols-3 gap-2 text-center">
                {[
                  { k: 'FCP', v: '0.4s' },
                  { k: 'LCP', v: '0.8s' },
                  { k: 'SEO', v: '100' },
                ].map((m) => (
                  <div
                    key={m.k}
                    className="py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10"
                  >
                    <div className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                      {m.v}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400">{m.k}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 3: Landing Pages (4 cols) */}
            <div className="md:col-span-3 lg:col-span-4 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] p-7 space-y-3.5 hover:border-bloom-primary/40 transition-colors shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-bloom-blue/10 text-bloom-blue flex items-center justify-center">
                <Zap size={19} />
              </div>
              <h3 className="font-heading text-lg font-bold">High-Converting Landing Pages</h3>
              <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                Focused campaign pages with clear visual hierarchy, fast load times, and built-in lead capture for paid & organic traffic.
              </p>
            </div>

            {/* Card 4: Custom Web Apps (4 cols) */}
            <div className="md:col-span-3 lg:col-span-4 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] p-7 space-y-3.5 hover:border-bloom-primary/40 transition-colors shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-bloom-primary/10 dark:bg-bloom-primary/20 text-bloom-primary dark:text-bloom-secondary flex items-center justify-center">
                <Code2 size={19} />
              </div>
              <h3 className="font-heading text-lg font-bold">Custom Web Apps & Portals</h3>
              <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                Client dashboards, booking flows, and SaaS MVPs powered by React, Next.js, and real-time cloud databases.
              </p>
            </div>

            {/* Card 5: E-Commerce (4 cols) */}
            <div className="md:col-span-6 lg:col-span-4 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] p-7 space-y-3.5 hover:border-bloom-primary/40 transition-colors shadow-sm">
              <div className="w-11 h-11 rounded-xl bg-bloom-blue/10 text-bloom-blue flex items-center justify-center">
                <ShoppingBag size={19} />
              </div>
              <h3 className="font-heading text-lg font-bold">Fast E-Commerce Storefronts</h3>
              <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                Frictionless product browsing, instant filtering, and conversion-tuned checkout experiences built for mobile shoppers.
              </p>
            </div>

            {/* Card 6: AI Assistants & Automation (12 cols sleek horizontal banner card) */}
            <div className="md:col-span-6 lg:col-span-12 rounded-3xl border border-bloom-primary/25 dark:border-bloom-primary/30 bg-gradient-to-r from-bloom-primary/10 via-white to-bloom-blue/10 dark:from-bloom-primary/20 dark:via-bloom-card dark:to-bloom-blue/15 p-7 sm:p-9 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-sm">
              <div className="space-y-2.5 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary font-semibold">
                  <Bot size={14} />
                  <span>AI-Native Capabilities</span>
                </div>
                <h3 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">
                  Smart AI Chatbots, Lead Routing & Workflow Automation
                </h3>
                <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                  Turn your website into an active 24/7 sales & support engine with custom-trained AI assistants, instant lead qualification, and automated CRM/WhatsApp notifications.
                </p>
              </div>
              <Link
                to="/contact"
                className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-semibold text-sm hover:opacity-95 transition-all shadow-md shadow-bloom-primary/20"
              >
                <span>Add AI to Your Site</span>
                <ArrowUpRight size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── INTERACTIVE PROCESS TIMELINE ──────────────────────────────────── */}
      <section className="py-24 border-y border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02]">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="max-w-xl mb-12 space-y-2">
            <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
              How We Ship
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight">
              From brief to production in four focused phases.
            </h2>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Left Phase Selector */}
            <div className="lg:col-span-5 space-y-2">
              {PROCESS_PHASES.map((p, idx) => {
                const isActive = activePhase === idx;
                return (
                  <button
                    key={p.num}
                    type="button"
                    onClick={() => setActivePhase(idx)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                      isActive
                        ? 'bg-white dark:bg-bloom-card border-bloom-primary/40 shadow-sm'
                        : 'border-transparent hover:bg-white/70 dark:hover:bg-white/5 text-slate-500 dark:text-bloom-text-muted'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={`font-mono text-xs font-bold ${
                          isActive ? 'text-bloom-primary dark:text-bloom-secondary' : 'text-slate-400'
                        }`}
                      >
                        {p.num}
                      </span>
                      <span className="font-heading font-semibold text-base text-slate-900 dark:text-white">
                        {p.title}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0 ${
                        isActive
                          ? 'bg-bloom-primary/10 text-bloom-primary dark:text-bloom-secondary'
                          : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-gray-300'
                      }`}
                    >
                      {p.day}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Right Active Phase Detail */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={PROCESS_PHASES[activePhase].num}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-bloom-card p-8 sm:p-10 space-y-6 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary">
                      Phase {PROCESS_PHASES[activePhase].num} · {PROCESS_PHASES[activePhase].day}
                    </span>
                    <Layers size={18} className="text-bloom-primary/60 dark:text-bloom-secondary/60" />
                  </div>
                  <h3 className="font-heading text-2xl sm:text-3xl font-bold">
                    {PROCESS_PHASES[activePhase].title}
                  </h3>
                  <p className="text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                    {PROCESS_PHASES[activePhase].summary}
                  </p>
                  <div className="pt-4 border-t border-slate-100 dark:border-white/10 space-y-2.5">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      Key Deliverables
                    </div>
                    <div className="grid sm:grid-cols-3 gap-2.5">
                      {PROCESS_PHASES[activePhase].deliverables.map((d) => (
                        <div
                          key={d}
                          className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-gray-200 bg-slate-50 dark:bg-white/5 px-3 py-2.5 rounded-xl border border-slate-200/70 dark:border-white/10"
                        >
                          <Check size={13} className="text-emerald-500 shrink-0" />
                          <span>{d}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* ── ENGAGEMENT TIERS ──────────────────────────────────────────────── */}
      <section id="packages" className="py-24 lg:py-28">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
              Engagement Tiers
            </span>
            <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight">
              Structured for speed, built to last.
            </h2>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {PACKAGES.map((pkg) => (
              <div
                key={pkg.name}
                className={`rounded-3xl p-8 flex flex-col border transition-all ${
                  pkg.featured
                    ? 'border-bloom-primary bg-gradient-to-b from-bloom-primary/[0.06] via-white to-white dark:from-bloom-primary/20 dark:via-bloom-card dark:to-bloom-card shadow-2xl shadow-bloom-primary/10'
                    : 'border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="font-heading text-xl font-bold">{pkg.name}</h3>
                  <span
                    className={`font-mono text-[11px] px-2.5 py-1 rounded-full ${
                      pkg.featured
                        ? 'bg-bloom-primary text-white'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-gray-300'
                    }`}
                  >
                    {pkg.timeline}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-bloom-text-muted">
                  {pkg.tagline}
                </p>

                <ul className="space-y-3 my-7 pt-6 border-t border-slate-100 dark:border-white/10 flex-1">
                  {pkg.items.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-sm">
                      <Check size={15} className="shrink-0 mt-0.5 text-emerald-500" />
                      <span className="text-slate-700 dark:text-gray-200">{item}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  to="/contact"
                  className={`w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full font-semibold text-sm transition-all ${
                    pkg.featured
                      ? 'bg-gradient-to-r from-bloom-primary to-bloom-blue text-white shadow-lg shadow-bloom-primary/25 hover:opacity-95'
                      : 'bg-slate-100 dark:bg-white/10 text-slate-900 dark:text-white hover:bg-bloom-primary hover:text-white'
                  }`}
                >
                  <span>Get Started</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SIDE-BY-SIDE FAQ + CLOSING CALLOUT ──────────────────────────────── */}
      <section className="py-20 lg:py-24 border-t border-slate-200/80 dark:border-white/10">
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Left Column: FAQ Accordion */}
            <div className="lg:col-span-7">
              <div className="mb-8 space-y-2">
                <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                  FAQ
                </span>
                <h2 className="font-heading text-3xl font-bold tracking-tight">
                  Frequently asked questions
                </h2>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-white/10 border-y border-slate-200 dark:border-white/10">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div key={item.q} className="py-5">
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="w-full flex items-center justify-between gap-4 text-left font-semibold text-base text-slate-900 dark:text-white"
                      >
                        <span>{item.q}</span>
                        {isOpen ? (
                          <Minus size={16} className="shrink-0 text-bloom-primary" />
                        ) : (
                          <Plus size={16} className="shrink-0 text-slate-400" />
                        )}
                      </button>
                      {isOpen && (
                        <p className="mt-3 text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed pr-8">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Editorial Callout Card */}
            <div className="lg:col-span-5 lg:sticky lg:top-28">
              <div className="rounded-3xl border border-bloom-primary/25 dark:border-white/10 bg-white/80 dark:bg-bloom-card/80 backdrop-blur-xl px-7 py-10 sm:px-9 sm:py-12 space-y-5 shadow-xl shadow-bloom-primary/[0.06]">
                <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary font-semibold">
                  <Sparkles size={13} />
                  <span>Ready when you are</span>
                </div>
                <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
                  Let’s build a website your competitors wish they had.
                </h2>
                <p className="text-slate-600 dark:text-bloom-text-muted text-sm sm:text-base leading-relaxed">
                  Share your goals and get a tailored scope + 48-hour interactive prototype roadmap.
                </p>
                <div className="pt-2">
                  <Link
                    to="/contact"
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-semibold text-sm hover:opacity-95 hover:-translate-y-0.5 transition-all shadow-lg shadow-bloom-primary/25"
                  >
                    <span>Book a Discovery Call</span>
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default WebsiteServices;
