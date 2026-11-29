import { useState } from 'react';
import { toast } from 'react-hot-toast';
import ContactInfo from '../components/contact/ContactInfo';
import FAQ from '../components/contact/FAQ';
import {
  Send,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Clock,
  Sparkles,
  User,
  Mail,
  Phone,
  Building2,
  Briefcase,
  MessageSquare,
  RotateCcw,
} from 'lucide-react';
import Reveal from '../components/common/Reveal';
import SEO from '../components/SEO';

const SERVICE_OPTIONS = [
  'Website Services (AI-Fast)',
  'Financial Services',
  'Accounting & FP&A',
  'Analytics & Dashboards',
  'Asset Management',
  'Financial Modeling',
  'Marketing & OMs',
  'Dedicated Offshore Pod',
];

const INITIAL_STATE = {
  name: '',
  email: '',
  phone: '',
  company: '',
  role: '',
  subject: '',
  message: '',
};

const Contact = () => {
  const [form, setForm] = useState(INITIAL_STATE);
  const [selectedServices, setSelectedServices] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const toggleService = (service) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    if (selectedServices.length === 0) {
      toast.error('Please select at least one service of interest.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const formData = new FormData();
    formData.append('access_key', import.meta.env.VITE_WEB3FORMS_ACCESS_KEY);
    formData.append(
      'subject',
      form.subject.trim() ||
        `New Inquiry from ${form.name} (${selectedServices.join(', ')})`
    );
    formData.append('name', form.name);
    formData.append('email', form.email);
    formData.append('phone', form.phone || 'Not provided');
    formData.append('company', form.company || 'Not provided');
    formData.append('role', form.role || 'Not provided');
    formData.append('services_interested', selectedServices.join(', '));
    formData.append('message', form.message);

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();

      if (data.success) {
        setSubmitted(true);
        toast.success('Inquiry sent! Our team will respond shortly.');
      } else {
        const msg = data.message || 'Could not send message. Please try again.';
        setErrorMsg(msg);
        toast.error(msg);
      }
    } catch {
      const msg = 'Network error sending message. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setForm(INITIAL_STATE);
    setSelectedServices([]);
    setSubmitted(false);
    setErrorMsg('');
  };

  const inputClass =
    'w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:border-bloom-primary focus:ring-1 focus:ring-bloom-primary/30 focus:bg-white dark:focus:bg-white/10 transition-all';

  return (
    <div className="bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
      <SEO
        title="Contact Us"
        description="Get in touch with Offshore Minds. Share your project scope for real estate KPO, financial modeling, analytics, or AI-accelerated website services."
        path="/contact"
        keywords="contact offshore minds, real estate outsourcing inquiries, website services quote, CRE support"
      />

      {/* Hero & Form Section */}
      <section className="relative pt-32 pb-20 lg:pb-28 overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-bloom-primary/10 dark:bg-bloom-primary/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-bloom-blue/5 dark:bg-bloom-blue/10 rounded-full blur-[100px]" />
        </div>

        <div className="container mx-auto px-4 relative z-10 max-w-7xl">
          {/* Hero Header */}
          <div className="text-center mb-14 lg:mb-20 flex flex-col items-center">
            <Reveal>
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-bloom-primary/10 dark:bg-white/5 border border-bloom-primary/25 dark:border-white/10 text-xs font-bold uppercase tracking-wider text-bloom-primary dark:text-bloom-secondary mb-5">
                <Sparkles size={13} />
                <span>Start a Conversation</span>
              </span>
            </Reveal>
            <Reveal delay={80}>
              <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold text-slate-900 dark:text-white mb-5 leading-tight">
                Let's <span className="text-bloom-primary">Grow Together</span>
              </h1>
            </Reveal>
            <Reveal delay={160}>
              <p className="text-lg sm:text-xl text-slate-600 dark:text-bloom-text-muted max-w-2xl mx-auto font-light leading-relaxed">
                Tell us about your goals and scope—we'll match you with the right specialist team within hours.
              </p>
            </Reveal>
          </div>

          {/* Two Equal Columns */}
          <div className="grid lg:grid-cols-2 gap-8 lg:gap-10 items-stretch">
            {/* ── LEFT COLUMN ── */}
            <div className="flex flex-col gap-6">
              {/* Visual Image Card */}
              <div className="relative h-[240px] rounded-3xl overflow-hidden shadow-xl border border-slate-200/90 dark:border-white/10 group">
                <img
                  src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80"
                  alt="Offshore Minds Global Office"
                  className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-slate-900/35 dark:bg-bloom-dark/45" />
                <div className="absolute bottom-0 left-0 w-full p-7 bg-gradient-to-t from-slate-950/95 via-slate-900/60 to-transparent">
                  <h3 className="text-2xl font-bold text-white mb-1">Global Reach,</h3>
                  <p className="text-bloom-secondary text-base font-medium">
                    Dedicated Institutional & Tech Talent.
                  </p>
                </div>
              </div>

              {/* Response SLA Cards */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white dark:bg-white/5 border border-slate-200/90 dark:border-white/10 p-5 shadow-sm">
                  <Clock size={20} className="text-bloom-primary mb-2" />
                  <div className="font-heading font-bold text-lg text-slate-900 dark:text-white">
                    &lt; 2 Hours
                  </div>
                  <div className="text-xs text-slate-500 dark:text-bloom-text-muted">
                    Avg. business-hour response
                  </div>
                </div>
                <div className="rounded-2xl bg-white dark:bg-white/5 border border-slate-200/90 dark:border-white/10 p-5 shadow-sm">
                  <ShieldCheck size={20} className="text-emerald-500 mb-2" />
                  <div className="font-heading font-bold text-lg text-slate-900 dark:text-white">
                    100% NDA
                  </div>
                  <div className="text-xs text-slate-500 dark:text-bloom-text-muted">
                    Confidentiality guaranteed
                  </div>
                </div>
              </div>

              {/* Contact Info Component */}
              <ContactInfo />
            </div>

            {/* ── RIGHT COLUMN: Clean Inquiry Form ── */}
            <div className="flex flex-col">
              <div className="bg-white dark:bg-white/5 backdrop-blur-md p-6 sm:p-8 lg:p-10 rounded-3xl shadow-xl border border-slate-200/90 dark:border-white/10 flex-1">
                {submitted ? (
                  <div className="h-full flex flex-col items-center justify-center py-14 text-center space-y-5">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                      <CheckCircle2 size={34} />
                    </div>
                    <h2 className="font-heading text-3xl font-bold text-slate-900 dark:text-white">
                      Inquiry Received!
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-bloom-text-muted max-w-md mx-auto leading-relaxed">
                      Thank you, <span className="font-semibold text-slate-900 dark:text-white">{form.name}</span>. We've received your brief for{' '}
                      <span className="font-semibold text-bloom-primary">{selectedServices.join(', ')}</span> and will reach out shortly.
                    </p>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-bloom-primary text-white font-bold text-sm hover:opacity-95 transition-all"
                    >
                      <RotateCcw size={15} />
                      <span>Send Another Inquiry</span>
                    </button>
                  </div>
                ) : (
                  <form className="space-y-6" onSubmit={onSubmit}>
                    {/* Form Header */}
                    <div className="border-b border-slate-100 dark:border-white/10 pb-5">
                      <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-heading">
                        Project Inquiry
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 dark:text-bloom-text-muted mt-1">
                        Select your services and share a few details so we can prepare a tailored response.
                      </p>
                    </div>

                    {/* Services Multi-Select */}
                    <div className="space-y-2.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-gray-300">
                        Services of Interest *
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {SERVICE_OPTIONS.map((service) => {
                          const active = selectedServices.includes(service);
                          return (
                            <button
                              key={service}
                              type="button"
                              onClick={() => toggleService(service)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                                active
                                  ? 'bg-bloom-primary text-white border-bloom-primary shadow-sm shadow-bloom-primary/20'
                                  : 'bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-gray-300 border-slate-200 dark:border-white/10 hover:border-bloom-primary/40'
                              }`}
                            >
                              {service}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Contact Details — 2-col grid */}
                    <div className="space-y-2.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-gray-300">
                        Your Details
                      </label>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="relative">
                          <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            placeholder="Full Name *"
                            required
                            className={inputClass}
                          />
                        </div>
                        <div className="relative">
                          <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            placeholder="Work Email *"
                            required
                            className={inputClass}
                          />
                        </div>
                        <div className="relative">
                          <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="tel"
                            name="phone"
                            value={form.phone}
                            onChange={handleChange}
                            placeholder="Phone / WhatsApp"
                            className={inputClass}
                          />
                        </div>
                        <div className="relative">
                          <Building2 size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            name="company"
                            value={form.company}
                            onChange={handleChange}
                            placeholder="Company / Firm Name"
                            className={inputClass}
                          />
                        </div>
                        <div className="relative sm:col-span-2">
                          <Briefcase size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            name="role"
                            value={form.role}
                            onChange={handleChange}
                            placeholder="Your Role / Title"
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Subject + Message */}
                    <div className="space-y-4">
                      <div className="relative">
                        <MessageSquare size={16} className="absolute left-4 top-4 text-slate-400" />
                        <input
                          type="text"
                          name="subject"
                          value={form.subject}
                          onChange={handleChange}
                          placeholder="Subject / Headline (Optional)"
                          className={inputClass}
                        />
                      </div>
                      <textarea
                        rows="5"
                        name="message"
                        value={form.message}
                        onChange={handleChange}
                        placeholder="Tell us about your project goals, current bottlenecks, or specific deliverables you need... *"
                        required
                        className="w-full p-4 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:outline-none focus:border-bloom-primary focus:ring-1 focus:ring-bloom-primary/30 focus:bg-white dark:focus:bg-white/10 transition-all resize-none"
                      />
                    </div>

                    {errorMsg && (
                      <p className="text-sm text-rose-500 font-medium text-center">{errorMsg}</p>
                    )}

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-bold py-4 px-8 rounded-xl hover:opacity-95 transition-all duration-300 w-full flex items-center justify-center gap-2 hover:-translate-y-0.5 shadow-lg shadow-bloom-primary/25 disabled:opacity-60 disabled:pointer-events-none"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          <span>Sending Inquiry...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Project Inquiry</span>
                          <Send size={17} />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <FAQ />
    </div>
  );
};

export default Contact;
