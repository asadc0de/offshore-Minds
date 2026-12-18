import { useState } from 'react';
import { Send, ArrowRight } from 'lucide-react';

const HomeContact = () => {
    const [result, setResult] = useState("");

    const onSubmit = async (event) => {
        event.preventDefault();
        setResult("Sending...");

        const formData = new FormData(event.target);
        formData.append("access_key", import.meta.env.VITE_WEB3FORMS_ACCESS_KEY);

        try {
            const response = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                setResult("Message sent successfully!");
                event.target.reset();
            } else {
                setResult("Error: " + data.message);
            }
        } catch (error) {
            setResult("Error sending message. Please try again.");
        }
    };

    return (
        <section className="bg-bloom-dark py-24 relative overflow-hidden border-t border-slate-200 dark:border-white/5 section-fade animate-on-scroll transition-colors duration-300">
            {/* Background elements */}
            <div className="absolute inset-0 bg-bloom-dark z-0">
                <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-bloom-primary/10 dark:bg-bloom-primary/20 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/4"></div>
                <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-secondary/10 dark:bg-secondary/10 rounded-full blur-[120px] translate-y-1/2 -translate-x-1/4"></div>
            </div>

            <div className="container mx-auto px-4 relative z-10">
                <div className="grid lg:grid-cols-2 gap-16 items-center">
                    {/* Left: Text */}
                    <div>
                        <div className="w-16 h-1 bg-bloom-primary mb-8"></div>
                        <h2 className="text-4xl md:text-5xl font-bold mb-6 leading-tight">
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-bloom-blue dark:from-white dark:to-bloom-blue">
                                The Smartest Business <br /> Decision You Will <br /> Make Today Is{' '}
                            </span>
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-bloom-primary to-cyan-400 dark:from-cyan-300 dark:to-bloom-secondary">
                                Free
                            </span>
                        </h2>
                        <p className="text-slate-600 dark:text-slate-200 text-lg md:text-xl mb-9 max-w-xl leading-relaxed font-normal">
                            Try Offshore Minds free for 30 days, zero risk, zero commitment, and 100% dedicated to delivering results for your business.
                        </p>
                        <div className="relative inline-flex group">
                            <span
                                aria-hidden="true"
                                className="absolute -inset-1 rounded-full bg-gradient-to-r from-bloom-primary via-blue-500 to-cyan-400 opacity-50 blur-md animate-pulse group-hover:opacity-85 transition-opacity duration-300"
                            />
                            <a
                                href="https://calendly.com/gyan-offshoreminds/30min?month=2025-12"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="relative inline-flex items-center gap-3 px-10 py-4 rounded-full font-bold text-base tracking-wider text-white bg-gradient-to-r from-bloom-primary via-blue-600 to-cyan-500 hover:from-bloom-primary/95 hover:to-cyan-400 shadow-[0_10px_30px_rgba(6,182,212,0.35)] ring-1 ring-cyan-300/40 hover:-translate-y-0.5 active:scale-[0.98] transition-all duration-300"
                            >
                                START FOR FREE TODAY
                                <ArrowRight size={19} className="transition-transform duration-300 group-hover:translate-x-1.5" />
                            </a>
                        </div>
                    </div>

                    {/* Right: Form */}
                    <div className="bg-white dark:bg-white/5 backdrop-blur-xl border border-slate-200/90 dark:border-white/10 rounded-3xl p-8 shadow-xl dark:shadow-2xl relative group">
                        <div className="absolute -inset-1 bg-gradient-to-r from-bloom-primary to-bloom-secondary rounded-3xl opacity-20 blur group-hover:opacity-40 transition duration-500 -z-10"></div>

                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-6 text-center">Send Us A Message</h3>
                        <form className="space-y-4" onSubmit={onSubmit}>
                            <div className="grid grid-cols-2 gap-4">
                                <input type="text" name="name" placeholder="Name" required className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:border-bloom-primary focus:bg-white dark:focus:bg-white/10 focus:ring-1 focus:ring-bloom-primary outline-none transition-all" />
                                <input type="email" name="email" placeholder="Email" required className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:border-bloom-primary focus:bg-white dark:focus:bg-white/10 focus:ring-1 focus:ring-bloom-primary outline-none transition-all" />
                            </div>
                            <input type="text" name="subject" placeholder="Subject" className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:border-bloom-primary focus:bg-white dark:focus:bg-white/10 focus:ring-1 focus:ring-bloom-primary outline-none transition-all" />
                            <textarea rows="4" name="message" placeholder="Message" required className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500 focus:border-bloom-primary focus:bg-white dark:focus:bg-white/10 focus:ring-1 focus:ring-bloom-primary outline-none resize-none"></textarea>

                            <button type="submit" className="w-full py-4 rounded-xl bg-bloom-primary text-white font-bold hover:bg-bloom-primary/90 transition-all duration-300 shadow-lg shadow-bloom-primary/25 flex items-center justify-center gap-2 group-hover:scale-[1.02]">
                                Send <Send size={18} />
                            </button>
                            {result && (
                                <p className={`text-center font-medium ${result.includes("Error") || result.includes("Sending") ? "text-slate-500 dark:text-bloom-text-muted" : "text-bloom-primary dark:text-bloom-secondary"}`}>
                                    {result}
                                </p>
                            )}
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default HomeContact;
