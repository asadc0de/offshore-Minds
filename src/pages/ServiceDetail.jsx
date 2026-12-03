import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { servicesData } from '../data/services';
import { SERVICE_PAGE_CONTENT } from '../data/servicePageContent';
import { getAllPages, getPageUrl } from '../utils/pageStorage';
import DynamicPage from './DynamicPage';
import TechStack from '../components/services/TechStack';
import ServiceTeam from '../components/services/ServiceTeam';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Plus,
  Minus,
  Layers,
  Sparkles,
  Gauge,
  Bot,
} from 'lucide-react';
import SEO from '../components/SEO';

const ServiceDetail = () => {
  const { serviceId } = useParams();
  const service = servicesData.find((s) => s.id === serviceId);
  const pageContent = SERVICE_PAGE_CONTENT[serviceId] || null;

  const [cmsSubPages, setCmsSubPages] = useState([]);
  const [activeTab, setActiveTab] = useState(0);
  const [activePhase, setActivePhase] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    setActiveTab(0);
    setActivePhase(0);
    setOpenFaq(0);
  }, [serviceId]);

  useEffect(() => {
    let active = true;
    const loadSubPages = async () => {
      if (!serviceId) return;
      try {
        const all = await getAllPages();
        if (!active) return;
        const matching = all.filter(
          (p) =>
            p &&
            p.status === 'published' &&
            (p.urlPrefix === `services/${serviceId}/` || p.parentServiceId === serviceId)
        );
        setCmsSubPages(
          matching.map((p) => ({
            id: p.slug,
            title: p.title,
            description: p.seoDescription || `Explore ${p.title}.`,
            image: p.ogImage || undefined,
            customUrl: getPageUrl(p),
          }))
        );
      } catch (_) {}
    };
    loadSubPages();
    return () => {
      active = false;
    };
  }, [serviceId]);

  // If not a static service, seamlessly check for a CMS Dynamic Page
  if (!service) {
    return <DynamicPage customSlug={serviceId} />;
  }

  const ServiceIcon = service.icon;
  const combinedSubServices = [...(service.subServices || []), ...cmsSubPages];
  const showcaseTabs = pageContent?.showcaseTabs || [];
  const currentShowcase = showcaseTabs[activeTab] || showcaseTabs[0];

  const serviceSchema = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.shortDescription,
    url: `https://offshoreminds.com/services/${service.id}`,
    provider: {
      '@type': 'Organization',
      name: 'Offshore Minds',
      url: 'https://offshoreminds.com',
    },
    serviceType: service.title,
    areaServed: 'Worldwide',
  };

  return (
    <div className="bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
      <SEO
        title={service.title}
        description={service.shortDescription}
        path={`/services/${service.id}`}
        keywords={`${service.title}, offshore minds, real estate outsourcing, CRE services`}
        schema={serviceSchema}
      />

      {/* ── EDITORIAL HERO (Matches WebsiteServices Studio Hero) ──────────── */}
      <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-24 border-b border-slate-200/80 dark:border-white/10 overflow-hidden">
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
              <span>{pageContent?.hero?.badgeLeft || service.title}</span>
              <span className="text-slate-300 dark:text-white/20">·</span>
              <span className="text-slate-800 dark:text-white">
                {pageContent?.hero?.badgeRight || 'Our Expertise'}
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06 }}
              className="font-heading text-4xl sm:text-6xl lg:text-[66px] font-bold tracking-[-0.03em] leading-[1.06] text-slate-900 dark:text-white"
            >
              {pageContent?.hero?.titleStart || service.title}{' '}
              {pageContent?.hero?.titleAccent && (
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-bloom-primary to-bloom-blue dark:from-bloom-secondary dark:to-bloom-blue">
                  {pageContent.hero.titleAccent}
                </span>
              )}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="text-base sm:text-xl text-slate-600 dark:text-bloom-text-muted max-w-2xl mx-auto leading-relaxed font-normal"
            >
              {service.shortDescription}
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
          {currentShowcase && (
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mt-14 w-full max-w-5xl mx-auto"
            >
              {/* Switcher Pills */}
              <div className="flex flex-wrap items-center justify-center gap-2 mb-5">
                {showcaseTabs.map((tab, idx) => {
                  const active = idx === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(idx)}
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

              {/* Minimal Studio Frame */}
              <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white/80 dark:bg-bloom-card/80 backdrop-blur-xl p-2 sm:p-3 shadow-2xl shadow-bloom-primary/[0.08] dark:shadow-black/50">
                <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-bloom-dark overflow-hidden">
                  {/* Chrome Bar */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-white/10">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-white/20" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-white/20" />
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-200 dark:bg-white/20" />
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 dark:text-bloom-text-muted truncate px-2">
                      {currentShowcase.url}
                    </span>
                    <span className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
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
                      className="relative p-6 sm:p-10 bg-gradient-to-br from-bloom-primary/10 via-transparent to-bloom-blue/10"
                    >
                      <div className="grid md:grid-cols-12 gap-8 items-center">
                        <div className="md:col-span-7 space-y-4 text-left">
                          <span className="inline-block text-[11px] font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary">
                            {currentShowcase.stack}
                          </span>
                          <h3 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-bloom-blue dark:from-white dark:to-bloom-secondary">
                            {currentShowcase.headline}
                          </h3>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {currentShowcase.pills.map((pill) => (
                              <span
                                key={pill}
                                className="px-3 py-1 rounded-full border border-slate-200 dark:border-white/10 bg-white/90 dark:bg-white/5 text-[11px] font-medium text-slate-600 dark:text-gray-300"
                              >
                                {pill}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Mini KPI Blocks */}
                        <div className="md:col-span-5 grid grid-cols-2 gap-3 text-left">
                          <div className="col-span-2 rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-white/5 p-4 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold text-slate-500 dark:text-bloom-text-muted">
                                {currentShowcase.progressLabel}
                              </span>
                              <span className="text-xs font-mono font-bold text-bloom-primary dark:text-bloom-secondary">
                                {currentShowcase.progressValue}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue"
                                style={{ width: currentShowcase.progressPercent || '92%' }}
                              />
                            </div>
                          </div>
                          <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-white/5 p-3.5">
                            <div className="text-[10px] font-mono text-slate-400">
                              {currentShowcase.stat1Label}
                            </div>
                            <div className="text-lg font-bold mt-0.5 text-slate-900 dark:text-white">
                              {currentShowcase.stat1Value}
                            </div>
                          </div>
                          <div className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-white/5 p-3.5">
                            <div className="text-[10px] font-mono text-slate-400">
                              {currentShowcase.stat2Label}
                            </div>
                            <div className="text-lg font-bold mt-0.5 text-emerald-600 dark:text-emerald-400">
                              {currentShowcase.stat2Value}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </section>

      {/* ── BENTO CAPABILITIES & SUB-SERVICES GRID ────────────────────────── */}
      <section id="capabilities" className="py-20 lg:py-28 border-t border-slate-200/80 dark:border-white/10">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
            <div className="space-y-3 max-w-xl">
              <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                Capabilities & Modules
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight">
                Specialized {service.title} built for institutional teams.
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-bloom-text-muted max-w-sm">
              Explore our core capabilities and specialized workflows tailored to your operations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-5">
            {/* Card 1: Featured Overview (7 cols) */}
            <div className="md:col-span-6 lg:col-span-7 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] p-7 sm:p-8 flex flex-col justify-between hover:border-bloom-primary/40 transition-colors shadow-sm">
              <div className="space-y-4">
                <div className="w-11 h-11 rounded-xl bg-bloom-primary/10 dark:bg-bloom-primary/20 text-bloom-primary dark:text-bloom-secondary flex items-center justify-center">
                  {ServiceIcon ? <ServiceIcon size={20} /> : <Layers size={20} />}
                </div>
                <h3 className="font-heading text-2xl font-bold tracking-tight">
                  End-to-End {service.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                  {service.overview || service.fullDescription}
                </p>
              </div>
              <div className="mt-7 pt-5 border-t border-slate-100 dark:border-white/10 flex flex-wrap gap-2">
                {combinedSubServices.slice(0, 4).map((sub) => (
                  <span
                    key={sub.id}
                    className="px-3 py-1 rounded-full bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-xs font-medium text-slate-600 dark:text-gray-300"
                  >
                    {sub.title}
                  </span>
                ))}
              </div>
            </div>

            {/* Card 2: Performance Metrics (5 cols) */}
            {pageContent?.metricsCard && (
              <div className="md:col-span-6 lg:col-span-5 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] p-7 sm:p-8 flex flex-col justify-between hover:border-bloom-primary/40 transition-colors shadow-sm">
                <div className="space-y-4">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <Gauge size={20} />
                  </div>
                  <h3 className="font-heading text-xl font-bold tracking-tight">
                    {pageContent.metricsCard.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                    {pageContent.metricsCard.description}
                  </p>
                  {pageContent.metricsCard.highlights && (
                    <ul className="space-y-2 pt-1">
                      {pageContent.metricsCard.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2 text-xs text-slate-700 dark:text-gray-300">
                          <Check size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="mt-7 grid grid-cols-3 gap-2 text-center">
                  {pageContent.metricsCard.stats.map((m) => (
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
            )}

            {/* Sub-Service Bento Cards (4 cols each) */}
            {combinedSubServices.map((sub, idx) => {
              const targetUrl = sub.customUrl || `/services/${service.id}/sub/${sub.id}`;
              return (
                <Link
                  key={sub.id || idx}
                  to={targetUrl}
                  className="md:col-span-3 lg:col-span-4 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] p-7 flex flex-col justify-between gap-4 hover:border-bloom-primary/50 hover:-translate-y-0.5 transition-all shadow-sm group"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded-full bg-bloom-primary/10 text-bloom-primary dark:text-bloom-secondary">
                        0{idx + 1} · Specialty
                      </span>
                      <ArrowUpRight
                        size={16}
                        className="text-slate-400 group-hover:text-bloom-primary group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                      />
                    </div>
                    <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white group-hover:text-bloom-primary dark:group-hover:text-bloom-secondary transition-colors">
                      {sub.title}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed line-clamp-3">
                      {sub.description}
                    </p>
                  </div>
                  <div className="text-xs font-semibold text-bloom-primary dark:text-bloom-secondary inline-flex items-center gap-1.5 pt-2">
                    <span>View Details</span>
                    <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </Link>
              );
            })}

            {/* AI / Strategic Advantage Full-Width Banner (12 cols) */}
            {pageContent?.aiBanner && (
              <div className="md:col-span-6 lg:col-span-12 rounded-3xl border border-bloom-primary/25 dark:border-bloom-primary/30 bg-gradient-to-r from-bloom-primary/10 via-white to-bloom-blue/10 dark:from-bloom-primary/20 dark:via-bloom-card dark:to-bloom-blue/15 p-7 sm:p-9 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-sm">
                <div className="space-y-2.5 max-w-2xl">
                  <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary font-semibold">
                    <Bot size={14} />
                    <span>{pageContent.aiBanner.badge}</span>
                  </div>
                  <h3 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">
                    {pageContent.aiBanner.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                    {pageContent.aiBanner.description}
                  </p>
                </div>
                <Link
                  to="/contact"
                  className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-semibold text-sm hover:opacity-95 transition-all shadow-md shadow-bloom-primary/20"
                >
                  <span>{pageContent.aiBanner.ctaText}</span>
                  <ArrowUpRight size={16} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── TECH STACK / TOOLS MARQUEE ────────────────────────────────────── */}
      <TechStack toolLogos={service.toolLogos} />

      {/* ── INTERACTIVE PROCESS TIMELINE ──────────────────────────────────── */}
      {pageContent?.processPhases && (
        <section className="py-24 border-y border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02]">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="max-w-xl mb-12 space-y-2">
              <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                How We Deliver
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight">
                From intake to execution in four focused phases.
              </h2>
            </div>

            <div className="grid lg:grid-cols-12 gap-8 items-start">
              {/* Left Phase Selector */}
              <div className="lg:col-span-5 space-y-2">
                {pageContent.processPhases.map((p, idx) => {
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
                    key={pageContent.processPhases[activePhase].num}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-bloom-card p-8 sm:p-10 space-y-6 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary">
                        Phase {pageContent.processPhases[activePhase].num} ·{' '}
                        {pageContent.processPhases[activePhase].day}
                      </span>
                      <Layers size={18} className="text-bloom-primary/60 dark:text-bloom-secondary/60" />
                    </div>
                    <h3 className="font-heading text-2xl sm:text-3xl font-bold">
                      {pageContent.processPhases[activePhase].title}
                    </h3>
                    <p className="text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                      {pageContent.processPhases[activePhase].summary}
                    </p>
                    <div className="pt-4 border-t border-slate-100 dark:border-white/10 space-y-2.5">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                        Key Deliverables
                      </div>
                      <div className="grid sm:grid-cols-3 gap-2.5">
                        {pageContent.processPhases[activePhase].deliverables.map((d) => (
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
      )}

      {/* ── ENGAGEMENT TIERS ──────────────────────────────────────────────── */}
      {pageContent?.packages && (
        <section id="packages" className="py-24 lg:py-28">
          <div className="container mx-auto px-4 max-w-6xl">
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                Engagement Models
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight">
                Flexible capacity, built around your deal flow.
              </h2>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              {pageContent.packages.map((pkg) => (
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
                      className={`font-mono text-[11px] px-2.5 py-1 rounded-full shrink-0 ${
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
      )}

      {/* ── SPECIALIST TEAM SECTION ───────────────────────────────────────── */}
      <ServiceTeam initialServiceId={service.id} />

      {/* ── MINIMAL EDITORIAL FAQ ─────────────────────────────────────────── */}
      {pageContent?.faqs && (
        <section className="py-20 border-t border-slate-200/80 dark:border-white/10">
          <div className="container mx-auto px-4 max-w-3xl">
            <div className="mb-10 space-y-2">
              <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                FAQ
              </span>
              <h2 className="font-heading text-3xl font-bold tracking-tight">
                Frequently asked questions
              </h2>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-white/10 border-y border-slate-200 dark:border-white/10">
              {pageContent.faqs.map((item, idx) => {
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
        </section>
      )}

      {/* ── EDITORIAL CLOSING CTA ─────────────────────────────────────────── */}
      {pageContent?.closingCta && (
        <section className="py-20">
          <div className="container mx-auto px-4 max-w-5xl">
            <div className="rounded-3xl border border-bloom-primary/25 dark:border-white/10 bg-white/80 dark:bg-bloom-card/80 backdrop-blur-xl px-6 py-14 sm:px-14 text-center space-y-5 shadow-xl shadow-bloom-primary/[0.06]">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary font-semibold">
                <Sparkles size={13} />
                <span>Ready when you are</span>
              </div>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight max-w-2xl mx-auto">
                {pageContent.closingCta.headline}
              </h2>
              <p className="text-slate-600 dark:text-bloom-text-muted max-w-xl mx-auto text-sm sm:text-base">
                {pageContent.closingCta.subtext}
              </p>
              <div className="pt-2">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-semibold text-sm hover:opacity-95 hover:-translate-y-0.5 transition-all shadow-lg shadow-bloom-primary/25"
                >
                  <span>Book a Discovery Call</span>
                  <ArrowRight size={15} />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default ServiceDetail;
