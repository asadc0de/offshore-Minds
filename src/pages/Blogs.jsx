import { useState } from 'react';
import BlogGrid from '../components/blogs/BlogGrid';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, Sparkles, X } from 'lucide-react';
import Reveal from '../components/common/Reveal';
import ServiceCard from '../components/ServiceCard';
import { servicesData } from '../data/services';
import SEO from '../components/SEO';
import coverImg from '../assets/cover.webp';

const Blogs = () => {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="bg-slate-50 dark:bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
      <SEO
        title="Blog & Insights"
        description="Read the latest insights on commercial real estate, financial modeling, accounting trends, and AI in CRE from the Offshore Minds team."
        path="/blogs"
        keywords="real estate blog, CRE insights, financial modeling articles, accounting trends, AI in real estate"
      />

      {/* Editorial Hero Banner with Integrated Search */}
      <section className="relative pt-28 pb-14 md:pt-32 md:pb-16 overflow-hidden bg-gradient-to-br from-[#081529] via-[#0F2747] to-[#153663] text-white">
        {/* Ambient Glow & Subtle Grid */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-24 right-1/4 w-[460px] h-[460px] bg-cyan-500/15 rounded-full blur-[120px]" />
          <div className="absolute -bottom-24 -left-16 w-[420px] h-[420px] bg-bloom-primary/20 rounded-full blur-[120px]" />
          <div
            className="absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.2) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
            }}
          />
        </div>

        <div className="container mx-auto px-4 max-w-7xl relative z-10">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-8">
              <Reveal>
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.16em] !bg-[#183B6E] border border-cyan-400/35 !text-cyan-200 mb-5">
                  <Sparkles size={12} className="text-cyan-300" />
                  Offshore Minds Research &amp; Insights
                </span>
              </Reveal>

              <Reveal delay={80}>
                <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight !text-white mb-4 leading-[1.08]">
                  Insights &amp; <span className="text-cyan-300">Perspectives</span>
                </h1>
              </Reveal>

              <Reveal delay={140}>
                <p className="text-base sm:text-lg !text-slate-200 font-light leading-relaxed max-w-2xl mb-8">
                  Explore our commercial real estate research, financial modeling frameworks, and AI-driven underwriting perspectives—built to help investors, operators, and CRE leaders make sharper decisions.
                </p>
              </Reveal>

              {/* Underlined Hero Search Bar (Reference-inspired, modern dark-navy UI) */}
              <Reveal delay={200} width="100%">
                <div className="max-w-2xl">
                  <div className="relative flex items-center border-b-2 border-white/30 focus-within:border-cyan-300 transition-colors pb-1">
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="SEARCH BY TOPIC, KEYWORD, OR AUTHOR"
                      aria-label="Search insights by topic, keyword, or author"
                      className="w-full bg-transparent py-3 pr-16 text-sm sm:text-base font-medium tracking-wide !text-white placeholder:text-slate-300/75 placeholder:text-xs sm:placeholder:text-sm placeholder:tracking-[0.12em] focus:outline-none"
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
                      <span className="p-1.5 text-cyan-300 pointer-events-none">
                        <Search size={19} />
                      </span>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Right Visual Accent Panel */}
            <div className="hidden lg:block lg:col-span-4">
              <Reveal delay={180}>
                <div className="relative rounded-2xl overflow-hidden border border-white/15 shadow-2xl shadow-black/30 aspect-[16/10] bg-[#102A4C]">
                  <img
                    src={coverImg}
                    alt="Commercial Real Estate Analytics & Insights"
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081529]/90 via-[#081529]/25 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider text-cyan-200">
                      CRE Intelligence Hub
                    </span>
                    <span className="px-2.5 py-1 rounded-full !bg-[#183B6E] border border-cyan-400/35 text-cyan-100 font-semibold">
                      Updated Weekly
                    </span>
                  </div>
                </div>
              </Reveal>
            </div>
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
