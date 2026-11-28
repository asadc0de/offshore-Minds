import logo from '../assets/logo.webp';
import logoDark from '../assets/logo-dark.png';
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, ChevronDown, Sparkles } from 'lucide-react';
import { servicesData } from '../data/services';
import ThemeToggle from './common/ThemeToggle';
import { getAllPages, getPageUrl } from '../utils/pageStorage';
import SitePromoOverlay from './common/SitePromoOverlay';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [navPages, setNavPages] = useState([]);
  const location = useLocation();
  const isHome = location.pathname === '/';

  useEffect(() => {
    const fetchNavPages = async () => {
      try {
        const all = await getAllPages();
        const nav = all.filter(p => p && p.includeInNav && p.status === 'published');
        setNavPages(nav);
      } catch (_) {
        // fail silently if offline or rules
      }
    };
    fetchNavPages();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Dynamic classes based on scroll and page:
  // At top of screen (home), nav is transparent/blended in both light and dark mode
  // When scrolled, frosted glass background, subtle border, and shadow appear smoothly
  const navBg = isHome && !isScrolled
    ? 'bg-transparent border-transparent shadow-none'
    : 'bg-white/90 backdrop-blur-md border-b border-slate-200/80 shadow-sm dark:bg-bloom-dark/85 dark:border-white/10 dark:shadow-lg';
  const textColor = 'text-slate-800 dark:text-white';
  const hoverColor = 'hover:text-bloom-primary dark:hover:text-bloom-secondary';

  const isActive = (path) =>
    location.pathname === path
      ? 'font-semibold text-bloom-primary dark:text-bloom-secondary outline-none'
      : `${textColor} ${hoverColor} outline-none transition-colors`;

  return (
    <header className={`fixed top-0 w-full z-50 transition-all duration-300 ${navBg}`}>
      <SitePromoOverlay />
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center outline-none">
            <img
              src={logoDark}
              alt="Offshore Minds"
              className="h-10 sm:h-12 md:h-14 lg:h-16 w-auto block dark:hidden transition-all duration-300"
            />
            <img
              src={logo}
              alt="Offshore Minds"
              className="h-10 sm:h-12 md:h-14 lg:h-16 w-auto hidden dark:block transition-all duration-300"
            />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-7">
            <Link to="/" className={isActive('/')}>Home</Link>
            <Link to="/about" className={isActive('/about')}>About Us</Link>

            {/* Services Dropdown */}
            <div className="relative group">
              <Link
                to="/services"
                className={`flex items-center gap-1 outline-none ${
                  location.pathname.startsWith('/services')
                    ? 'text-bloom-primary dark:text-bloom-secondary font-semibold'
                    : `${textColor} ${hoverColor}`
                }`}
              >
                Services <ChevronDown size={16} />
              </Link>
              <div className="absolute top-full left-0 mt-3 w-80 bg-white dark:bg-bloom-dark/95 backdrop-blur-xl rounded-2xl shadow-[0_12px_40px_-6px_rgba(15,23,42,0.14),0_4px_16px_-2px_rgba(15,23,42,0.06)] dark:shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 transform translate-y-2 group-hover:translate-y-0 p-3 border border-slate-200/90 dark:border-white/10">
                <div className="flex flex-col gap-2">
                  {servicesData.map((service) => {
                    const subNavPages = navPages.filter(
                      (pg) => pg.urlPrefix === `services/${service.id}/` || pg.parentServiceId === service.id
                    );
                    return (
                      <div key={service.id} className="flex flex-col gap-1">
                        <Link
                          to={`/services/${service.id}`}
                          className="block px-4 py-2.5 text-sm text-slate-800 dark:text-gray-200 bg-slate-50/80 hover:bg-indigo-50 dark:bg-white/5 dark:hover:bg-white/10 hover:text-bloom-primary dark:hover:text-white rounded-xl border border-slate-200/80 hover:border-bloom-primary/40 dark:border-white/5 dark:hover:border-white/20 transition-all duration-200 outline-none font-medium hover:shadow-sm"
                        >
                          {service.title}
                        </Link>
                        {subNavPages.map((pg) => (
                          <Link
                            key={pg.id}
                            to={getPageUrl(pg)}
                            className="flex items-center justify-between pl-7 pr-3 py-1.5 text-xs text-slate-600 dark:text-gray-300 hover:text-bloom-primary dark:hover:text-white hover:bg-indigo-50/70 dark:hover:bg-white/5 rounded-lg transition-colors"
                          >
                            <span className="truncate pr-2">↳ {pg.title}</span>
                          </Link>
                        ))}
                      </div>
                    );
                  })}
                  {navPages
                    .filter((pg) => !servicesData.some((s) => pg.urlPrefix === `services/${s.id}/` || pg.parentServiceId === s.id))
                    .map((pg) => (
                    <Link
                      key={pg.id}
                      to={getPageUrl(pg)}
                      className="flex items-center justify-between px-4 py-2.5 text-sm text-slate-800 dark:text-gray-200 bg-bloom-primary/5 hover:bg-indigo-50 dark:bg-white/5 dark:hover:bg-white/10 hover:text-bloom-primary dark:hover:text-white rounded-xl border border-bloom-primary/20 hover:border-bloom-primary/40 dark:border-white/5 dark:hover:border-white/20 transition-all duration-200 outline-none font-medium hover:shadow-sm"
                    >
                      <span className="truncate pr-2">{pg.title}</span>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-bloom-primary/20 text-bloom-primary shrink-0">
                        New
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            <Link to="/case-studies" className={isActive('/case-studies')}>Case Studies</Link>
            <Link to="/blogs" className={isActive('/blogs')}>Blogs</Link>
            <Link to="/careers" className={isActive('/careers')}>Careers</Link>
            <Link to="/contact" className={isActive('/contact')}>
              Contact Us
            </Link>

            <Link to="/offshoreminds-ai" className="relative group inline-flex items-center justify-center ml-1 outline-none">
              <div className="absolute -inset-0.5 bg-gradient-to-r from-bloom-primary via-purple-500 to-bloom-secondary rounded-lg blur opacity-50 group-hover:opacity-100 transition duration-500 group-hover:duration-200 animate-pulse"></div>
              <div className="relative px-3.5 py-2 bg-white/90 dark:bg-white/10 backdrop-blur-md border border-slate-200/90 dark:border-white/20 text-slate-800 dark:text-white shadow-[0_0_12px_rgba(139,92,246,0.25)] hover:shadow-[0_0_22px_rgba(139,92,246,0.45)] rounded-lg leading-none flex items-center justify-center gap-2 transition-all">
                <Sparkles className="w-4 h-4 text-bloom-primary dark:text-bloom-secondary" />
                <span className="text-sm font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-gray-200 bg-clip-text text-transparent">OffshoreMinds.AI</span>
              </div>
            </Link>

            {/* Theme Toggle Button */}
            <ThemeToggle className="ml-1" />
          </nav>

          {/* Mobile Right Controls */}
          <div className="flex items-center gap-3 md:hidden">
            <ThemeToggle />
            <button
              className={`p-2 rounded-lg ${textColor}`}
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle Menu"
            >
              {isOpen ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden py-4 bg-white/95 dark:bg-bloom-dark/95 backdrop-blur-xl absolute top-20 left-0 right-0 shadow-2xl border-t border-slate-200 dark:border-white/10 px-4 flex flex-col gap-3 max-h-[calc(100vh-5rem)] overflow-y-auto">
            <Link
              to="/"
              onClick={() => setIsOpen(false)}
              className="block py-2.5 px-4 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg text-slate-800 dark:text-white font-medium"
            >
              Home
            </Link>
            <Link
              to="/about"
              onClick={() => setIsOpen(false)}
              className="block py-2.5 px-4 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg text-slate-800 dark:text-white font-medium"
            >
              About Us
            </Link>
            <div className="py-2 border-y border-slate-200 dark:border-white/10">
              <p className="px-4 py-2 text-xs font-bold text-slate-500 dark:text-gray-500 uppercase tracking-wider">Services</p>
              {servicesData.map((service) => (
                <Link
                  key={service.id}
                  to={`/services/${service.id}`}
                  onClick={() => setIsOpen(false)}
                  className="block py-2 pl-8 pr-4 text-sm text-slate-600 dark:text-gray-300 hover:text-bloom-primary dark:hover:text-white"
                >
                  {service.title}
                </Link>
              ))}
              {navPages.map((pg) => (
                <Link
                  key={pg.id}
                  to={getPageUrl(pg)}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-between py-2 pl-8 pr-4 text-sm text-bloom-primary dark:text-bloom-secondary hover:underline"
                >
                  <span className="truncate">{pg.title}</span>
                  <span className="text-[9px] font-bold px-1.5 py-0.2 bg-bloom-primary/20 rounded">CMS</span>
                </Link>
              ))}
            </div>
            <Link
              to="/case-studies"
              onClick={() => setIsOpen(false)}
              className="block py-2.5 px-4 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg text-slate-800 dark:text-white font-medium"
            >
              Case Studies
            </Link>
            <Link
              to="/blogs"
              onClick={() => setIsOpen(false)}
              className="block py-2.5 px-4 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg text-slate-800 dark:text-white font-medium"
            >
              Blogs
            </Link>
            <Link
              to="/careers"
              onClick={() => setIsOpen(false)}
              className="block py-2.5 px-4 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg text-slate-800 dark:text-white font-medium"
            >
              Careers
            </Link>

            <div className="pt-2">
              <Link
                to="/contact"
                onClick={() => setIsOpen(false)}
                className="w-full block text-center py-3 rounded-xl bg-bloom-primary text-white font-medium shadow-md shadow-bloom-primary/20"
              >
                Contact Us
              </Link>
            </div>
            <Link
              to="/offshoreminds-ai"
              onClick={() => setIsOpen(false)}
              className="relative group my-1 block"
            >
              <div className="absolute -inset-0.5 bg-gradient-to-r from-bloom-primary via-purple-500 to-bloom-secondary rounded-xl blur opacity-60 animate-pulse"></div>
              <div className="relative px-4 py-3 bg-white dark:bg-bloom-dark rounded-xl flex items-center justify-between border border-slate-200 dark:border-white/10 shadow-sm">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-bloom-primary dark:text-bloom-secondary" />
                  <span className="text-sm font-bold text-slate-800 dark:text-white">OffshoreMinds.AI</span>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white bg-bloom-primary rounded-md">Coming Soon</span>
              </div>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
