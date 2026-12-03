import { useState, useEffect } from 'react';
import BlogGrid from '../components/blogs/BlogGrid';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import Reveal from '../components/common/Reveal';
import { getCachedCategories, getCategories } from '../utils/categoryStorage';
import ServiceCard from '../components/ServiceCard';
import { servicesData } from '../data/services';
import SEO from '../components/SEO';

const Blogs = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [categories, setCategories] = useState(() => ["All", ...getCachedCategories().blogCategories]);

  useEffect(() => {
    let active = true;
    getCategories().then((res) => {
      if (active && res?.blogCategories) {
        setCategories(["All", ...res.blogCategories]);
      }
    });
    return () => { active = false; };
  }, []);

  return (
    <div className="bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
      <SEO
        title="Blog"
        description="Read the latest insights on commercial real estate, financial modeling, accounting trends, and AI in CRE from the Offshore Minds team."
        path="/blogs"
        keywords="real estate blog, CRE insights, financial modeling articles, accounting trends, AI in real estate"
      />
      {/* Hero */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-bloom-primary/10 dark:bg-bloom-primary/20 rounded-full blur-[120px] animate-pulse float-soft"></div>
          <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-bloom-blue/10 rounded-full blur-[100px] pointer-events-none"></div>
        </div>

        <div className="container mx-auto px-4 relative z-10 text-center flex flex-col items-center">
          <Reveal>
            <span className="text-bloom-blue font-semibold tracking-wider uppercase text-sm mb-4 block">Our Latest Thinking</span>
          </Reveal>
          <Reveal delay={100}>
            <h1 className="text-5xl md:text-7xl font-bold text-slate-900 dark:text-white mb-6 leading-tight">
              Insights & <span className="text-bloom-primary">News</span>
            </h1>
          </Reveal>
          <Reveal delay={200}>
            <p className="text-xl text-slate-600 dark:text-bloom-text-muted font-light leading-relaxed max-w-2xl mx-auto">
              Explore the latest trends, strategies, and technologies shaping the future of real estate outsourcing.
            </p>
          </Reveal>
        </div>

        {/* Fade Bottom */}
        <div className="absolute bottom-0 w-full h-24 bg-gradient-to-t from-bloom-dark to-transparent z-10"></div>
      </section>

      {/* Search & Category Filter */}
      <section className="py-8 relative z-10">
        <div className="container mx-auto px-4 max-w-6xl space-y-6">
          <Reveal width="100%">
            <div className="max-w-2xl mx-auto relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-bloom-primary/30 to-bloom-blue/30 rounded-full blur opacity-0 group-focus-within:opacity-100 transition duration-300 pointer-events-none" />
              <div className="relative flex items-center">
                <Search size={18} className="absolute left-5 z-10 text-slate-400 dark:text-gray-300 group-focus-within:text-bloom-primary transition-colors pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search articles by title, topic, or keyword..."
                  className="w-full pl-12 pr-12 py-4 rounded-full bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 text-sm sm:text-base text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-400 focus:outline-none focus:border-bloom-primary shadow-sm dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)] backdrop-blur-md transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-3.5 z-10 p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
          </Reveal>

          <Reveal>
            <div className="flex flex-wrap justify-center gap-2.5">
              {categories.map((category, index) => (
                <button
                  key={index}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-6 py-3 rounded-full font-semibold text-sm transition-all ${selectedCategory === category
                    ? 'bg-bloom-primary text-white shadow-lg shadow-bloom-primary/30'
                    : 'bg-white dark:bg-white/5 text-slate-700 dark:text-white border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/10 hover:border-bloom-primary/50 shadow-sm'
                    }`}
                >
                  {category}
                </button>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-12 relative z-10">
        <div className="container mx-auto px-4 max-w-6xl">
          <Reveal delay={200}>
            <BlogGrid selectedCategory={selectedCategory} searchQuery={searchQuery} />
          </Reveal>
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
