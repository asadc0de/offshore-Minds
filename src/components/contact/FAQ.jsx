import { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { getCachedFaqs, getFaqs } from '../../utils/faqStorage';

const FAQ = () => {
    const [questions, setQuestions] = useState(() => getCachedFaqs());
    const [openIndex, setOpenIndex] = useState(null);

    useEffect(() => {
        let active = true;
        getFaqs().then((items) => {
            if (active && Array.isArray(items) && items.length > 0) {
                setQuestions(items);
            }
        });
        return () => { active = false; };
    }, []);

    return (
        <section className="py-24 bg-bloom-dark relative overflow-hidden transition-colors duration-300">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-bloom-blue/5 rounded-full blur-[120px] pointer-events-none"></div>

            <div className="container mx-auto px-4 max-w-3xl relative z-10">
                <div className="text-center mb-16">
                    <span className="text-bloom-blue font-semibold tracking-wider uppercase text-sm mb-3 block">Got Questions?</span>
                    <h2 className="text-3xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4 font-heading">Frequently Asked Questions</h2>
                </div>

                <div className="space-y-4">
                    {questions.map((item, i) => (
                        <div
                            key={i}
                            className={`rounded-2xl border transition-all duration-300 overflow-hidden shadow-sm ${
                                openIndex === i
                                    ? 'bg-slate-50 dark:bg-white/10 border-bloom-primary/50'
                                    : 'bg-white dark:bg-white/5 border-slate-200/90 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/10'
                            }`}
                        >
                            <button
                                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                                className="w-full flex items-center justify-between p-6 text-left"
                            >
                                <span className={`font-bold text-lg ${openIndex === i ? 'text-bloom-primary' : 'text-slate-900 dark:text-white'}`}>{item.q}</span>
                                {openIndex === i ? <ChevronUp size={20} className="text-bloom-primary shrink-0" /> : <ChevronDown size={20} className="text-slate-400 dark:text-gray-400 shrink-0" />}
                            </button>

                            {openIndex === i && (
                                <div className="p-6 pt-0 text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                                    {item.a}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default FAQ;
