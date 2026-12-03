import Reveal from '../common/Reveal';

const TechStack = ({ toolLogos }) => {
    if (!toolLogos || toolLogos.length === 0) return null;

    return (
        <section className="py-12 bg-bloom-dark border-y border-slate-200/80 dark:border-white/5">
            <div className="container mx-auto px-4">
                <Reveal width="100%">
                    <div className="text-center">
                        <h2 className="text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-bloom-blue dark:from-white dark:to-bloom-blue text-2xl md:text-3xl font-bold uppercase tracking-[0.2em] mb-12">Role Specific Tools & Technologies</h2>

                        <div className="marquee-wrapper">
                            <div className="marquee-track py-4">
                                {[...toolLogos, ...toolLogos, ...toolLogos].map((tool, index) => {
                                    const isImage = typeof tool === 'object' && tool.logo;

                                    if (isImage) {
                                        return (
                                            <div
                                                key={index}
                                                className="tool-logo-tile flex items-center justify-center w-36 h-16 px-4 py-2.5 rounded-2xl bg-[#0f1328] dark:bg-transparent border border-slate-800/15 dark:border-transparent shadow-sm dark:shadow-none cursor-default group shrink-0 mx-4 transition-all duration-300"
                                            >
                                                <img
                                                    src={tool.logo}
                                                    alt={tool.name}
                                                    className="max-h-full max-w-full object-contain transition-all duration-300 opacity-95 dark:opacity-85 group-hover:opacity-100 group-hover:scale-110"
                                                />
                                            </div>
                                        );
                                    }

                                    return (
                                        <div key={index} className="flex items-center justify-center px-10 py-3 rounded-full bg-slate-900/5 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-900/10 dark:hover:bg-white/10 hover:border-slate-300 dark:hover:border-white/20 transition-all cursor-default shrink-0 mx-3">
                                            <span className="text-xl font-bold text-slate-900 dark:text-white font-mono whitespace-nowrap">
                                                {typeof tool === 'string' ? tool : tool.name}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </Reveal>
            </div>
        </section>
    );
};

export default TechStack;
