import { useState } from 'react';
import BlogGrid from '../components/blogs/BlogGrid';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, Sparkles, X } from 'lucide-react';
import Reveal from '../components/common/Reveal';
import ServiceCard from '../components/ServiceCard';
import { servicesData } from '../data/services';
import SEO from '../components/SEO';

const TRENDING_TOPICS = ['AI', 'Financial Modeling', 'Multifamily', 'GAAP', 'Cap Rates'];

const Blogs = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const showSearchExtras = isSearchFocused || searchQuery.trim().length > 0;

  return (
    <div className="bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
      <SEO
        title="Blog & Insights"
        description="Read the latest insights on commercial real estate, financial modeling, accounting trends, and AI in CRE from the Offshore Minds team."
        path="/blogs"
        keywords="real estate blog, CRE insights, financial modeling articles, accounting trends, AI in real estate"
      />

      {/* Clean Editorial Hero Banner */}
      <section className="relative pt-32 pb-16 md:pt-36 md:pb-20 overflow-hidden">
        {/* Site-Matched Ambient Glow */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-bloom-primary/10 dark:bg-bloom-primary/20 rounded-full blur-[120px] animate-pulse float-soft" />
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-bloom-blue/10 rounded-full blur-[110px]" />
        </div>

        <div className="container mx-auto px-4 max-w-7xl relative z-10 text-center flex flex-col items-center">
          <div className="max-w-3xl mx-auto flex flex-col items-center">
            <Reveal>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.16em] bg-bloom-primary/10 border border-bloom-primary/25 text-bloom-primary dark:text-bloom-secondary mb-6">
                <Sparkles size={12} className="text-bloom-primary dark:text-bloom-secondary" />
                Offshore Minds Research &amp; Insights
              </span>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white mb-5 leading-[1.06]">
                Insights &amp; <span className="text-bloom-primary">Perspectives</span>
              </h1>
            </Reveal>

            <Reveal delay={140}>
              <p className="text-base sm:text-lg text-slate-600 dark:text-bloom-text-muted font-light leading-relaxed max-w-2xl mx-auto mb-10">
                Commercial real estate research, financial modeling frameworks, and AI-driven underwriting perspectives to help investors and operators make sharper decisions.
              </p>
            </Reveal>

            {/* Minimal Line Search -> Expands with Interactive Suggestions on Focus/Type */}
            <Reveal delay={200} width="100%">
              <div className="max-w-2xl mx-auto text-left">
                <div className="relative">
                  <div className="relative flex items-center">
                    <input
                      type="text"
                      value={searchQuery}
                      onFocus={() => setIsSearchFocused(true)}
                      onBlur={() => setTimeout(() => setIsSearchFocused(false), 160)}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="SEARCH BY TOPIC, KEYWORD, OR AUTHOR"
                      aria-label="Search insights by topic, keyword, or author"
                      className="hero-underline-input w-full bg-transparent py-3.5 pr-16 text-sm sm:text-base font-medium tracking-wide text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 placeholder:text-xs sm:placeholder:text-sm placeholder:tracking-[0.14em] focus:outline-none"
                    />
                    <div className="absolute right-0 flex items-center gap-1.5">
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors"
                        >
                          <X size={16} />
                        </button>
                      )}
                      <Search
                        size={19}
                        className={`transition-colors duration-300 pointer-events-none ${
                          showSearchExtras
                            ? 'text-bloom-primary'
                            : 'text-slate-400 dark:text-slate-400'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Base thin line + Animated active bloom gradient line */}
                  <div className="relative h-[2px] w-full bg-slate-300 dark:bg-white/20 overflow-hidden rounded-full">
                    <div
                      className={`absolute inset-y-0 left-0 w-full bg-gradient-to-r from-bloom-primary via-bloom-blue to-indigo-500 transition-transform duration-300 origin-center ${
                        showSearchExtras ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </div>
                </div>

                {/* Interactive Reveal Panel on Focus / Typing */}
                <div
                  className={`overflow-hidden transition-all duration-300 ${
                    showSearchExtras ? 'max-h-28 opacity-100 mt-4' : 'max-h-0 opacity-0 mt-0'
                  }`}
                >
                  {searchQuery.trim() ? (
                    <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-bloom-primary animate-pulse" />
                        Filtering insights for{' '}
                        <strong className="text-bloom-primary dark:text-bloom-secondary">
                          &ldquo;{searchQuery.trim()}&rdquo;
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="text-bloom-primary dark:text-bloom-secondary hover:underline font-semibold underline-offset-4 transition-colors"
                      >
                        Reset search
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mr-1">
                        Trending:
                      </span>
                      {TRENDING_TOPICS.map((topic) => (
                        <button
                          key={topic}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSearchQuery(topic);
                          }}
                          className="px-3 py-1 rounded-full text-xs font-medium bg-white dark:bg-white/5 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-bloom-primary hover:text-bloom-primary dark:hover:text-white transition-colors shadow-sm"
                        >
                          {topic}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Main Sidebar + Blog Grid + Inline Newsletter */}
      <section className="py-10 md:py-14 relative z-10">
        <div className="container mx-auto px-4 max-w-7xl">
          <BlogGrid searchQuery={searchQuery} onClearSearch={() => setSearchQuery('')} />
        </div>
      </section>

      {/* Services Links Section */}
      <section className="py-24 relative overflow-hidden bg-slate-100/50 dark:bg-bloom-dark/50 border-y border-slate-200 dark:border-white/5 transition-colors duration-300">
        <div className="container mx-auto px-4 relative z-10">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <Reveal width="100%">
              <span className="text-bloom-blue font-semibold uppercase tracking-widest text-sm mb-4 block">Take the Next Step</span>
            </Reveal>
            <Reveal delay={100} width="100%">
              <h2 className="text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-6">Explore Our <span className="text-bloom-primary">Services</span></h2>
            </Reveal>
            <Reveal delay={200} width="100%">
              <p className="text-slate-600 dark:text-bloom-text-muted text-lg">
                Discover how our specialized expertise can be tailored to meet your unique real estate challenges.
              </p>
            </Reveal>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {servicesData.map((service, index) => (
              <Reveal key={service.id} delay={index * 100} width="100%" height="100%">
                <ServiceCard
                  icon={service.icon}
                  title={service.title}
                  description={service.shortDescription}
                  link={`/services/${service.id}`}
                />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Pre-Footer Call to Action */}
      <section className="py-24 relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-bloom-primary/10 rounded-full blur-[100px] pointer-events-none"></div>

        <div className="container mx-auto px-4 relative z-10 text-center flex flex-col items-center">
          <Reveal>
            <span className="text-bloom-blue font-semibold tracking-wider uppercase text-sm mb-3 block">Ready to Scale?</span>
          </Reveal>
          <Reveal delay={100}>
            <h2 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-bloom-blue dark:from-white dark:to-bloom-blue mb-6">Get Your Free Consultation</h2>
          </Reveal>
          <Reveal delay={200}>
            <p className="text-slate-600 dark:text-bloom-text-muted max-w-2xl mx-auto mb-10 text-lg">
              Discover how our specialized KPO services can transform your real estate operations and drive efficiency.
            </p>
          </Reveal>
          <Reveal delay={300}>
            <Link to="/contact" className="inline-flex items-center gap-2 bg-bloom-primary text-white font-bold py-4 px-10 rounded-full hover:bg-slate-900 dark:hover:bg-white dark:hover:text-bloom-dark transition-all duration-300 shadow-[0_0_20px_rgba(93,92,222,0.3)] hover:shadow-xl">
              Contact Us Today <ArrowRight size={18} />
            </Link>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default Blogs;
