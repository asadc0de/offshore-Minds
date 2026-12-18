import { useState, useEffect } from 'react';
import { Plus, Minus } from 'lucide-react';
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
            <div className="container mx-auto px-4 max-w-4xl relative z-10">
                <div className="text-center mb-14 space-y-3">
                    <span className="text-xs font-mono font-semibold uppercase tracking-[0.2em] text-bloom-primary dark:text-bloom-blue block">
                        Got Questions?
                    </span>
                    <h2 className="text-3xl md:text-5xl font-bold text-slate-900 dark:text-white font-heading tracking-tight">
                        Frequently Asked Questions
                    </h2>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-white/10 border-y border-slate-200 dark:border-white/10">
                    {questions.map((item, i) => {
                        const isOpen = openIndex === i;
                        return (
                            <div key={i} className="py-6 transition-colors">
                                <button
                                    type="button"
                                    onClick={() => setOpenIndex(isOpen ? null : i)}
                                    aria-expanded={isOpen}
                                    className="w-full flex items-center justify-between gap-6 text-left group"
                                >
                                    <span
                                        className={`text-base sm:text-lg font-semibold leading-snug transition-colors ${
                                            isOpen
                                                ? 'text-bloom-primary dark:text-bloom-secondary'
                                                : 'text-slate-900 dark:text-white group-hover:text-bloom-primary dark:group-hover:text-bloom-secondary'
                                        }`}
                                    >
                                        {item.q}
                                    </span>
                                    <span
                                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                            isOpen
                                                ? 'bg-bloom-primary/10 text-bloom-primary dark:text-bloom-secondary'
                                                : 'text-slate-400 dark:text-gray-400 group-hover:text-slate-700 dark:group-hover:text-white'
                                        }`}
                                    >
                                        {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                                    </span>
                                </button>

                                {isOpen && (
                                    <div className="mt-3.5 pr-10 text-sm sm:text-base text-slate-600 dark:text-bloom-text-muted leading-relaxed">
                                        {item.a}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default FAQ;
