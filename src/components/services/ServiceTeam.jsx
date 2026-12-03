import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, CheckCircle2, Layers, Workflow } from 'lucide-react';
import CountUp from '../common/CountUp';
import { servicesData } from '../../data/services';

const getGridColsClass = (count) => {
    if (count <= 1) return 'grid-cols-1';
    if (count === 2) return 'grid-cols-1 sm:grid-cols-2';
    if (count === 3) return 'grid-cols-1 sm:grid-cols-3';
    if (count === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
};

const ServiceTeam = ({
    initialServiceId,
    customTitle,
    customDescription,
    customHeading,
    customLabel,
    customExpValue,
    customExpLabel,
    customCapabilities,
    customHighlight,
    processPhases,
}) => {
    const [selectedServiceId, setSelectedServiceId] = useState(initialServiceId || servicesData[0].id);
    const [activeTab, setActiveTab] = useState('capabilities'); // 'capabilities' | 'delivery'
    const [activeCap, setActiveCap] = useState(0);
    const [activePhase, setActivePhase] = useState(0);

    const selectedService = servicesData.find((s) => s.id === selectedServiceId) || servicesData[0];

    const hasPhases = Array.isArray(processPhases) && processPhases.length > 0;
    const displayTitle =
        customTitle ||
        (hasPhases ? "Expert Team, Capabilities & Delivery" : "Expert Team & Capabilities");
    const displayDescription =
        customDescription ||
        selectedService?.teamDescription ||
        "Our team comprises highly skilled professionals from top universities, including CPAs, Master's degrees, and MBAs. With over four years of experience, we ensure that only the best experts join our ranks.";
    const displayHeading = customHeading || selectedService?.teamHeading || "Our Team";
    const displayLabel = customLabel || (hasPhases ? "Our Expertise & How We Deliver" : "Our Expertise");
    const displayExpValue = customExpValue || "4";
    const displayExpLabel = customExpLabel || "Years of Average Experience";
    const displayCapabilities = customCapabilities || selectedService?.capabilities || [];

    useEffect(() => {
        if (initialServiceId) {
            setSelectedServiceId(initialServiceId);
        }
    }, [initialServiceId]);

    useEffect(() => {
        setActiveCap(0);
        setActivePhase(0);
        setActiveTab('capabilities');
    }, [selectedServiceId, displayCapabilities.length, processPhases?.length]);

    if ((!displayCapabilities || displayCapabilities.length === 0) && !hasPhases) return null;

    const currentCap = displayCapabilities[activeCap] || displayCapabilities[0];
    const currentPhase = hasPhases ? (processPhases[activePhase] || processPhases[0]) : null;
    const showDelivery = activeTab === 'delivery' && hasPhases && currentPhase;

    const itemsCount = showDelivery ? processPhases.length : displayCapabilities.length;

    return (
        <section className="py-24 border-y border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02] relative overflow-hidden">
            <div className="container mx-auto px-4 max-w-6xl relative z-10">
                {/* Header: Unified Expertise & Delivery Intro + Experience Badge */}
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-10">
                    <div className="max-w-2xl space-y-3">
                        <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold block">
                            {displayLabel}
                        </span>
                        <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                            {displayTitle}
                        </h2>
                        <p className="text-sm sm:text-base text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                            {displayDescription}
                        </p>
                    </div>

                    {customHighlight ? (
                        <div className="lg:max-w-sm p-5 rounded-2xl bg-white dark:bg-bloom-card border border-slate-200/90 dark:border-white/10 shadow-sm flex items-start gap-3.5 shrink-0">
                            <div className="w-10 h-10 bg-bloom-primary/10 dark:bg-bloom-primary/20 rounded-xl flex items-center justify-center text-bloom-primary dark:text-bloom-secondary shrink-0">
                                <CheckCircle2 size={20} />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                                    {customHighlight.title}
                                </h3>
                                <p className="text-xs text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                                    {customHighlight.description}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="inline-flex items-center gap-4 px-5 py-4 rounded-2xl bg-white dark:bg-bloom-card border border-slate-200/90 dark:border-white/10 shadow-sm shrink-0 self-start lg:self-end">
                            <div className="w-12 h-12 bg-gradient-to-br from-bloom-primary to-bloom-blue rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-md shadow-bloom-primary/20">
                                <CountUp end={parseInt(displayExpValue, 10) || 4} suffix="+" duration={2000} />
                            </div>
                            <div className="text-sm text-slate-600 dark:text-bloom-text-muted leading-tight">
                                <span className="text-slate-900 dark:text-white font-bold block">
                                    {displayExpLabel}
                                </span>
                                <span className="text-xs">
                                    {customExpValue ? displayHeading : "per team member"}
                                </span>
                            </div>
                        </div>
                    )}
                </div>

                {/* Mode Switcher when Delivery Phases are present */}
                {hasPhases && displayCapabilities.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                        <div className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/10 shadow-sm">
                            <button
                                type="button"
                                onClick={() => setActiveTab('capabilities')}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                    activeTab === 'capabilities'
                                        ? 'bg-gradient-to-r from-bloom-primary to-bloom-blue text-white shadow-md shadow-bloom-primary/20'
                                        : 'text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                <Layers size={14} />
                                <span>Core Capabilities ({displayCapabilities.length})</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('delivery')}
                                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                    activeTab === 'delivery'
                                        ? 'bg-gradient-to-r from-bloom-primary to-bloom-blue text-white shadow-md shadow-bloom-primary/20'
                                        : 'text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                <Workflow size={14} />
                                <span>How We Deliver ({processPhases.length} Phases)</span>
                            </button>
                        </div>
                    </div>
                )}

                {/* Balanced Horizontal Selector Cards */}
                <div className={`grid ${getGridColsClass(itemsCount)} gap-3 mb-6`}>
                    {showDelivery
                        ? processPhases.map((p, idx) => {
                              const isActive = activePhase === idx;
                              return (
                                  <button
                                      key={p.num || idx}
                                      type="button"
                                      onClick={() => setActivePhase(idx)}
                                      className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                                          isActive
                                              ? 'border-bloom-primary bg-white dark:bg-bloom-card shadow-lg shadow-bloom-primary/10 ring-1 ring-bloom-primary/30'
                                              : 'border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] hover:border-slate-300 dark:hover:border-white/25'
                                      }`}
                                  >
                                      <div className="flex items-center justify-between gap-2">
                                          <span
                                              className={`font-mono text-xs font-bold ${
                                                  isActive ? 'text-bloom-primary dark:text-bloom-secondary' : 'text-slate-400'
                                              }`}
                                          >
                                              PHASE {p.num}
                                          </span>
                                          <span
                                              className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full ${
                                                  isActive
                                                      ? 'bg-bloom-primary/10 text-bloom-primary dark:text-bloom-secondary'
                                                      : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-gray-300'
                                              }`}
                                          >
                                              {p.day}
                                          </span>
                                      </div>
                                      <span className="font-heading font-semibold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                                          {p.title}
                                      </span>
                                  </button>
                              );
                          })
                        : displayCapabilities.map((cap, idx) => {
                              const isActive = activeCap === idx;
                              const num = String(idx + 1).padStart(2, '0');
                              return (
                                  <button
                                      key={cap.title || idx}
                                      type="button"
                                      onClick={() => setActiveCap(idx)}
                                      className={`text-left p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3 ${
                                          isActive
                                              ? 'border-bloom-primary bg-white dark:bg-bloom-card shadow-lg shadow-bloom-primary/10 ring-1 ring-bloom-primary/30'
                                              : 'border-slate-200/80 dark:border-white/10 bg-white/70 dark:bg-white/[0.03] hover:border-slate-300 dark:hover:border-white/25'
                                      }`}
                                  >
                                      <div className="flex items-center justify-between gap-2">
                                          <span
                                              className={`font-mono text-xs font-bold ${
                                                  isActive ? 'text-bloom-primary dark:text-bloom-secondary' : 'text-slate-400'
                                              }`}
                                          >
                                              {num}
                                          </span>
                                          <span
                                              className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full ${
                                                  isActive
                                                      ? 'bg-bloom-primary/10 text-bloom-primary dark:text-bloom-secondary'
                                                      : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-gray-300'
                                              }`}
                                          >
                                              {cap.details?.length || 0} items
                                          </span>
                                      </div>
                                      <span className="font-heading font-semibold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                                          {cap.title}
                                      </span>
                                  </button>
                              );
                          })}
                </div>

                {/* Full-Width Balanced Detail Panel */}
                <AnimatePresence mode="wait">
                    {showDelivery ? (
                        <motion.div
                            key={`phase-${selectedServiceId}-${currentPhase.num}`}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-bloom-card p-7 sm:p-9 space-y-6 shadow-sm"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-white/10">
                                <div className="space-y-1.5">
                                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary block">
                                        Phase {currentPhase.num} · {currentPhase.day}
                                    </span>
                                    <h3 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                                        {currentPhase.title}
                                    </h3>
                                </div>
                                <Workflow size={22} className="text-bloom-primary/60 dark:text-bloom-secondary/60 shrink-0 hidden sm:block" />
                            </div>

                            <p className="text-sm sm:text-base text-slate-600 dark:text-bloom-text-muted leading-relaxed max-w-3xl">
                                {currentPhase.summary}
                            </p>

                            <div className="space-y-3">
                                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                                    Key Deliverables
                                </div>
                                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {(currentPhase.deliverables || []).map((d) => (
                                        <div
                                            key={d}
                                            className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-gray-200 bg-slate-50 dark:bg-white/5 px-4 py-3 rounded-xl border border-slate-200/70 dark:border-white/10"
                                        >
                                            <Check size={14} className="text-emerald-500 shrink-0" />
                                            <span>{d}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key={`cap-${selectedServiceId}-${activeCap}-${currentCap.title}`}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-bloom-card p-7 sm:p-9 space-y-6 shadow-sm"
                        >
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-white/10">
                                <div className="space-y-1.5">
                                    <span className="font-mono text-xs font-semibold uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary block">
                                        Capability {String(activeCap + 1).padStart(2, '0')} · {displayHeading}
                                    </span>
                                    <h3 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                                        {currentCap.title}
                                    </h3>
                                </div>
                                <Layers size={22} className="text-bloom-primary/60 dark:text-bloom-secondary/60 shrink-0 hidden sm:block" />
                            </div>

                            <div className="space-y-3">
                                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                                    Core Deliverables &amp; Capabilities
                                </div>
                                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {(currentCap.details || []).map((detail, dIdx) => (
                                        <div
                                            key={dIdx}
                                            className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-gray-200 bg-slate-50 dark:bg-white/5 px-4 py-3 rounded-xl border border-slate-200/70 dark:border-white/10"
                                        >
                                            <Check size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                                            <span>{detail}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </section>
    );
};

export default ServiceTeam;
