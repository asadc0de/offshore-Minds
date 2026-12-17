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
    <div className="bg-slate-50 dark:bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
      <SEO
        title="Blog & Insights"
        description="Read the latest insights on commercial real estate, financial modeling, accounting trends, and AI in CRE from the Offshore Minds team."
        path="/blogs"
        keywords="real estate blog, CRE insights, financial modeling articles, accounting trends, AI in real estate"
      />

      {/* Clean Editorial Hero Banner */}
      <section className="relative pt-32 pb-16 md:pt-36 md:pb-20 overflow-hidden bg-gradient-to-br from-[#071326] via-[#0D2342] to-[#13325C] text-white">
        {/* Subtle Ambient Glow */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-28 right-1/4 w-[480px] h-[480px] bg-cyan-500/12 rounded-full blur-[130px]" />
          <div className="absolute -bottom-28 left-1/6 w-[420px] h-[420px] bg-bloom-primary/18 rounded-full blur-[130px]" />
        </div>

        <div className="container mx-auto px-4 max-w-7xl relative z-10">
          <div className="max-w-3xl">
            <Reveal>
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.16em] !bg-[#183B6E] border border-cyan-400/35 !text-cyan-200 mb-6">
                <Sparkles size={12} className="text-cyan-300" />
                Offshore Minds Research &amp; Insights
              </span>
            </Reveal>

            <Reveal delay={80}>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight !text-white mb-5 leading-[1.06]">
                Insights &amp; <span className="text-cyan-300">Perspectives</span>
              </h1>
            </Reveal>

            <Reveal delay={140}>
              <p className="text-base sm:text-lg !text-slate-200/90 font-light leading-relaxed max-w-2xl mb-10">
                Commercial real estate research, financial modeling frameworks, and AI-driven underwriting perspectives to help investors and operators make sharper decisions.
              </p>
            </Reveal>

            {/* Minimal Line Search -> Expands with Interactive Suggestions on Focus/Type */}
            <Reveal delay={200} width="100%">
              <div className="max-w-2xl">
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
                      className="hero-underline-input w-full bg-transparent py-3.5 pr-16 text-sm sm:text-base font-medium tracking-wide !text-white placeholder:text-slate-300/75 placeholder:text-xs sm:placeholder:text-sm placeholder:tracking-[0.14em] focus:outline-none"
                    />
                    <div className="absolute right-0 flex items-center gap-1.5">
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="p-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                        >
                          <X size={16} />
                        </button>
                      )}
                      <Search
                        size={19}
                        className={`transition-colors duration-300 pointer-events-none ${
                          showSearchExtras ? 'text-cyan-300' : 'text-slate-300/80'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Base thin line + Animated active cyan gradient line */}
                  <div className="relative h-[2px] w-full bg-white/25 overflow-hidden rounded-full">
                    <div
                      className={`absolute inset-y-0 left-0 w-full bg-gradient-to-r from-cyan-300 via-sky-400 to-indigo-400 transition-transform duration-300 origin-left ${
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
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-cyan-300 animate-pulse" />
                        Filtering insights for{' '}
                        <strong className="text-cyan-200">&ldquo;{searchQuery.trim()}&rdquo;</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="text-cyan-300 hover:text-white font-semibold underline underline-offset-4 transition-colors"
                      >
                        Reset search
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-300 mr-1">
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
                          className="px-3 py-1 rounded-full text-xs font-medium !bg-[#183B6E] border border-cyan-400/30 !text-cyan-100 hover:!bg-cyan-400/20 hover:border-cyan-300 transition-colors"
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
