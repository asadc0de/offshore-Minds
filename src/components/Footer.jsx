import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Linkedin, X, Instagram, Facebook } from 'lucide-react';
import logo from '../assets/logo.webp';
import logoDark from '../assets/logo-dark.png';
import { servicesData } from '../data/services';
import {
  getCachedFooterDirectory,
  getFooterDirectory,
} from '../utils/siteContentStorage';

const Footer = () => {
  const [directoryRows, setDirectoryRows] = useState(getCachedFooterDirectory);

  useEffect(() => {
    let mounted = true;
    getFooterDirectory().then((rows) => {
      if (mounted && Array.isArray(rows) && rows.length > 0) {
        setDirectoryRows(rows);
      }
    });

    const handleUpdate = (e) => {
      if (Array.isArray(e.detail)) {
        setDirectoryRows(e.detail);
      }
    };
    window.addEventListener('footerDirectoryUpdated', handleUpdate);
    return () => {
      mounted = false;
      window.removeEventListener('footerDirectoryUpdated', handleUpdate);
    };
  }, []);
  return (
    <footer className="bg-slate-50 dark:bg-bloom-dark text-slate-800 dark:text-white pt-20 pb-4 border-t border-slate-200 dark:border-white/5 transition-colors duration-300">
      <div className="container mx-auto px-4">

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 mb-12">

          {/* Col 1: Brand */}
          <div className="lg:col-span-1">
            <Link to="/" className="inline-block mb-6">
              <img src={logoDark} alt="Offshore Minds" className="h-16 w-auto block dark:hidden" />
              <img src={logo} alt="Offshore Minds" className="h-16 w-auto hidden dark:block" />
            </Link>
            <p className="text-slate-600 dark:text-bloom-text-muted text-sm mb-6">Offshore Minds Pvt Ltd.</p>
            <div className="flex gap-4">
              <a href="https://linkedin.com/company/offshore-minds" target="_blank" rel="noopener noreferrer" className="bg-slate-200/80 dark:bg-white/5 p-2 rounded-lg text-slate-700 dark:text-white hover:bg-bloom-primary hover:text-white transition-colors" aria-label="LinkedIn"><Linkedin size={20} /></a>
              <a href="https://x.com/Offshore_Minds?t=eUSUE7KF8oeYvHy-00Y5rA&s=09" target="_blank" rel="noopener noreferrer" className="bg-slate-200/80 dark:bg-white/5 p-2 rounded-lg text-slate-700 dark:text-white hover:bg-bloom-primary hover:text-white transition-colors" aria-label="X / Twitter"><X size={20} /></a>
              <a href="https://www.instagram.com/offshoreminds" target="_blank" rel="noopener noreferrer" className="bg-slate-200/80 dark:bg-white/5 p-2 rounded-lg text-slate-700 dark:text-white hover:bg-bloom-primary hover:text-white transition-colors" aria-label="Instagram"><Instagram size={20} /></a>
              <a href="https://www.facebook.com/profile.php?id=61563836794375" target="_blank" rel="noopener noreferrer" className="bg-slate-200/80 dark:bg-white/5 p-2 rounded-lg text-slate-700 dark:text-white hover:bg-bloom-primary hover:text-white transition-colors" aria-label="Facebook"><Facebook size={20} /></a>
              <a href="#" className="bg-slate-200/80 dark:bg-white/5 p-2 rounded-lg text-slate-700 dark:text-white hover:bg-bloom-primary hover:text-white transition-colors font-bold flex items-center justify-center w-9 h-9">G</a>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="font-heading text-lg font-bold mb-6 text-slate-900 dark:text-white">Quick Links</h4>
            <ul className="space-y-3 text-sm">
              <li><Link to="/about" className="text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors">About Company</Link></li>
              <li><Link to="/services" className="text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors">Services We Provide</Link></li>
              <li><Link to="/about" className="text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors">How we Operate</Link></li>
              <li><Link to="/about" className="text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors">Who We are</Link></li>
              <li><Link to="/careers" className="text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors">Join Our Team (Careers)</Link></li>
            </ul>
          </div>

          {/* Col 3: Legal Pages */}
          <div>
            <h4 className="font-heading text-lg font-bold mb-6 text-slate-900 dark:text-white">Legal Pages</h4>
            <ul className="space-y-3 text-sm">
              <li><Link to="/privacy-policy" className="text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms-and-conditions" className="text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors">Terms & Conditions</Link></li>
              <li><Link to="/disclaimers" className="text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors">Disclaimers</Link></li>
            </ul>
          </div>

          {/* Col 4: Our Services */}
          <div>
            <h4 className="font-heading text-lg font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-bloom-blue dark:from-white dark:to-bloom-blue">
              Our Services
            </h4>
            <ul className="space-y-2.5 text-sm">
              {servicesData.map((service) => (
                <li key={service.id}>
                  <Link
                    to={`/services/${service.id}`}
                    className="text-slate-600 dark:text-bloom-text-muted hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors"
                  >
                    {service.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 5: Addresses (Headquarters) */}
          <div>
            <h4 className="font-heading text-sm font-bold mb-2 text-slate-900 dark:text-white">Our US Headquarters</h4>
            <p className="text-slate-600 dark:text-bloom-text-muted text-xs mb-6 leading-relaxed">
              205 W 37th St. Fl 8, New York, NY, 10018
            </p>

            <h4 className="font-heading text-sm font-bold mb-2 text-slate-900 dark:text-white">Our India Headquarters</h4>
            <p className="text-slate-600 dark:text-bloom-text-muted text-xs mb-6 leading-relaxed">
              H-41 Lal Market, Vikas Puri, New Delhi 110018
            </p>
          </div>

        </div>

        {/* Directory Rows: Software, Property Types, Who We Serve, How We Work */}
        {directoryRows.length > 0 && (
          <div className="border-t border-slate-200 dark:border-white/10 divide-y divide-slate-200/60 dark:divide-white/[0.06] py-2">
            {directoryRows.map((row) => (
              <div
                key={row.id}
                className="flex flex-col md:flex-row md:items-baseline gap-2 md:gap-6 py-3.5"
              >
                {/* Aligned Row Title */}
                <div className="md:w-48 shrink-0">
                  <span className="inline-block border-l-2 border-bloom-primary pl-2.5 font-heading text-xs font-semibold tracking-wide text-slate-900 dark:text-white">
                    {row.label}
                  </span>
                </div>

                {/* Clean Inline Links with Subtle Hover Highlight */}
                <div className="flex flex-wrap items-center gap-y-1.5 text-xs text-slate-600 dark:text-bloom-text-muted">
                  {(row.items || []).map((item, idx) => {
                    const url = (item.url || '').trim();
                    const isExternal = /^https?:\/\//i.test(url);
                    const hasLink = Boolean(url && url !== '#');
                    const linkClass =
                      'px-2 py-0.5 rounded-md hover:bg-bloom-primary/10 dark:hover:bg-white/10 hover:text-bloom-primary dark:hover:text-white transition-colors';

                    return (
                      <span key={item.id || `${row.id}-${idx}`} className="inline-flex items-center">
                        {idx > 0 && (
                          <span aria-hidden="true" className="mx-0.5 text-slate-300 dark:text-white/20 select-none">
                            /
                          </span>
                        )}
                        {hasLink ? (
                          isExternal ? (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={linkClass}
                            >
                              {item.label}
                            </a>
                          ) : (
                            <Link to={url} className={linkClass}>
                              {item.label}
                            </Link>
                          )
                        ) : (
                          <span className="px-2 py-0.5">{item.label}</span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="border-t border-slate-200 dark:border-white/10 pt-6 flex flex-col md:flex-row justify-between items-center text-slate-500 text-xs text-center md:text-left">
          <p>&copy; 2026 Offshore Minds Pvt Ltd.</p>
          <p>Powered by Offshore Minds</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
