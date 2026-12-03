import { useState, useRef, useEffect } from 'react';
import CaseStudyItem from '../components/case-studies/CaseStudyItem';
import HomeContact from '../components/home/HomeContact';
import Reveal from '../components/common/Reveal';
import ServiceCard from '../components/ServiceCard';
import { servicesData } from '../data/services';
import { caseStudiesData } from '../data/caseStudies';
import { getCachedCategories, getCategories } from '../utils/categoryStorage';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import SEO from '../components/SEO';

const STUDIES_PER_PAGE = 3;

const getPageNumbers = (current, total) => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let i = start; i <= end; i++) {
    pages.push(i);
  }
  if (current < total - 2) pages.push('...');
  pages.push(total);
  return pages;
};

const CaseStudies = () => {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [categories, setCategories] = useState(() => ["All", ...getCachedCategories().caseStudyCategories]);
  const listTopRef = useRef(null);

  useEffect(() => {
    let active = true;
    getCategories().then((res) => {
      if (active && res?.caseStudyCategories) {
        setCategories(["All", ...res.caseStudyCategories]);
      }
    });
    return () => { active = false; };
  }, []);

  const filteredStudies = caseStudiesData.filter(study => {
    const matchesCategory = selectedCategory === "All" || 
      (Array.isArray(study.category) 
        ? study.category.includes(selectedCategory) 
        : study.category === selectedCategory);
    const matchesSearch = searchQuery === "" ||
      study.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      study.challenge.toLowerCase().includes(searchQuery.toLowerCase()) ||
      study.solution.toLowerCase().includes(searchQuery.toLowerCase()) ||
      study.keywords.some(keyword => keyword.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesSearch;
  });

  const totalPages = Math.max(1, Math.ceil(filteredStudies.length / STUDIES_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * STUDIES_PER_PAGE;
  const visibleStudies = filteredStudies.slice(startIdx, startIdx + STUDIES_PER_PAGE);

  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    setCurrentPage(1);
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    setCurrentPage(1);
  };

  const handlePageChange = (page) => {
    if (page < 1 || page > totalPages || page === safePage) return;
    setCurrentPage(page);
    if (listTopRef.current) {
      const y = listTopRef.current.getBoundingClientRect().top + window.scrollY - 120;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
      <SEO
        title="Case Studies"
        description="Explore real-world case studies demonstrating how Offshore Minds delivers real estate financial modeling, underwriting, and asset management support."
        path="/case-studies"
        keywords="commercial real estate case studies, financial modeling examples, ARGUS modeling results, real estate underwriting portfolio"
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
            <span className="text-bloom-blue font-semibold tracking-wider uppercase text-sm mb-4 block">Success Stories</span>
          </Reveal>
          <Reveal delay={100}>
            <h1 className="text-5xl md:text-7xl font-bold text-slate-900 dark:text-white mb-6 leading-tight">
              Case <span className="text-bloom-primary">Studies</span>
            </h1>
          </Reveal>
          <Reveal delay={200}>
            <p className="text-xl text-slate-600 dark:text-bloom-text-muted font-light leading-relaxed max-w-2xl mx-auto">
              Our portfolio exemplifies top-tier financial, accounting, and analytical services crafted specifically for real estate professionals.
            </p>
          </Reveal>
        </div>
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
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search case studies by title, challenge, or keyword..."
                  className="w-full pl-12 pr-12 py-4 rounded-full bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/15 text-sm sm:text-base text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-400 focus:outline-none focus:border-bloom-primary shadow-sm dark:shadow-[0_4px_24px_rgba(0,0,0,0.25)] backdrop-blur-md transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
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
                  onClick={() => handleCategoryChange(category)}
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

      <section ref={listTopRef} className="py-20 relative">
        <div className="container mx-auto px-4 max-w-6xl space-y-16 relative z-10">
          {visibleStudies.length > 0 ? (
            <>
              {visibleStudies.map((study, index) => (
                <Reveal key={study.id} width="100%">
                  <CaseStudyItem
                    study={study}
                    isReversed={index % 2 !== 0}
                  />
                </Reveal>
              ))}

              {/* Numbered Pagination */}
              {totalPages > 1 && (
                <nav aria-label="Case studies pagination" className="flex items-center justify-center gap-1.5 sm:gap-2 pt-4 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage - 1)}
                    disabled={safePage === 1}
                    aria-label="Previous page"
                    className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-gray-300 hover:border-bloom-primary/50 hover:text-bloom-primary disabled:opacity-35 disabled:pointer-events-none transition-all"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  {getPageNumbers(safePage, totalPages).map((item, idx) =>
                    item === '...' ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="w-8 h-10 flex items-center justify-center text-slate-400 dark:text-gray-500 font-semibold select-none"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handlePageChange(item)}
                        aria-current={safePage === item ? 'page' : undefined}
                        className={`min-w-[40px] h-10 px-3 rounded-xl font-bold text-sm border transition-all ${
                          safePage === item
                            ? 'bg-bloom-primary text-white border-bloom-primary shadow-md shadow-bloom-primary/25'
                            : 'bg-white dark:bg-white/5 text-slate-700 dark:text-gray-300 border-slate-200 dark:border-white/10 hover:border-bloom-primary/50 hover:text-bloom-primary'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => handlePageChange(safePage + 1)}
                    disabled={safePage === totalPages}
                    aria-label="Next page"
                    className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-gray-300 hover:border-bloom-primary/50 hover:text-bloom-primary disabled:opacity-35 disabled:pointer-events-none transition-all"
                  >
                    <ChevronRight size={18} />
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className="text-center py-20">
              <p className="text-slate-500 dark:text-bloom-text-muted text-lg">No case studies found matching your criteria.</p>
            </div>
          )}
        </div>
      </section>

      {/* Explore Our Services Section */}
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

      <HomeContact />
    </div>
  );
};

export default CaseStudies;
