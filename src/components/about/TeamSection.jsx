import { useState, useEffect } from 'react';
import { Linkedin, X } from 'lucide-react';
import Reveal from '../common/Reveal';
import { getCachedTeamExperts, getTeamExperts } from '../../utils/siteContentStorage';


const TeamSection = () => {
    const [selectedMember, setSelectedMember] = useState(null);
    const [team, setTeam] = useState(() => getCachedTeamExperts());

    useEffect(() => {
        let active = true;
        getTeamExperts().then((items) => {
            if (active && Array.isArray(items) && items.length > 0) {
                setTeam(items);
            }
        });
        return () => { active = false; };
    }, []);

    // Scroll Lock logic
    useEffect(() => {
        if (selectedMember) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => {
            document.body.style.overflow = 'unset';
        };
    }, [selectedMember]);

    return (
        <section className="py-24 bg-bloom-dark relative overflow-hidden">
            <div className="container mx-auto px-6 relative z-10">
                <div className="text-center max-w-3xl mx-auto mb-16 flex flex-col items-center">
                    <Reveal>
                        <span className="text-bloom-primary font-semibold tracking-wider uppercase text-sm">Our Team</span>
                    </Reveal>
                    <Reveal delay={100}>
                        <h2 className="text-4xl md:text-5xl font-bold font-heading mt-3 mb-6 text-slate-900 dark:text-white">
                            Meet the Experts
                        </h2>
                    </Reveal>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 justify-center">
                    {team.map((member, index) => (
                        <div key={index} className="h-full">
                            <Reveal delay={index * 100} width="100%" height="100%">
                                <div
                                    className="group text-center h-full flex flex-col items-center cursor-pointer"
                                    onClick={() => setSelectedMember(member)}
                                >
                                    <div className="relative inline-block mb-6 shrink-0">
                                        {/* Glowing Ring */}
                                        <div className="absolute inset-0 rounded-full border-2 border-bloom-primary/30 group-hover:border-bloom-primary scale-105 transition-all duration-500"></div>

                                        <div className="w-32 h-32 rounded-full overflow-hidden relative z-10 mx-auto border-2 border-white/10">
                                            <img
                                                src={member.image}
                                                alt={member.name}
                                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                            />
                                        </div>

                                        {/* LinkedIn Indicator */}
                                        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-bloom-primary text-white p-2 rounded-full opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-2 group-hover:translate-y-0 z-20 shadow-xl">
                                            <Linkedin className="w-4 h-4" />
                                        </div>
                                    </div>

                                    <div className="mt-auto">
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1 group-hover:text-bloom-blue transition-colors">{member.name}</h3>
                                        <p className="text-slate-600 dark:text-bloom-text-muted text-sm font-medium">{member.role}</p>
                                    </div>
                                </div>
                            </Reveal>
                        </div>
                    ))}
                </div>
            </div>

            {/* Team Member Modal */}
            {selectedMember && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
                    {/* Backdrop */}
                    <div
                        className="absolute inset-0 bg-slate-900/60 dark:bg-bloom-dark/80 backdrop-blur-md"
                        onClick={() => setSelectedMember(null)}
                    ></div>

                    {/* Modal Content */}
                    <div className="bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-3xl p-8 max-w-2xl w-full relative z-10 backdrop-blur-2xl shadow-2xl animate-in fade-in zoom-in duration-300">
                        <button
                            onClick={() => setSelectedMember(null)}
                            className="absolute top-6 right-6 text-slate-400 hover:text-slate-700 dark:text-white/50 dark:hover:text-white transition-colors"
                        >
                            <X className="w-6 h-6" />
                        </button>

                        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start text-center md:text-left">
                            <div className="w-40 h-40 rounded-3xl overflow-hidden shrink-0 border-2 border-slate-200 dark:border-white/10 shadow-xl">
                                <img
                                    src={selectedMember.image}
                                    alt={selectedMember.name}
                                    className="w-full h-full object-cover"
                                />
                            </div>

                            <div className="flex flex-col h-full">
                                <div className="mb-4">
                                    <h3 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">{selectedMember.name}</h3>
                                    <p className="text-bloom-blue font-semibold">{selectedMember.role}</p>
                                </div>

                                <p className="text-slate-600 dark:text-bloom-text-muted leading-relaxed mb-6 font-light">
                                    {selectedMember.bio}
                                </p>

                                <div className="mt-auto flex items-center justify-center md:justify-start gap-4">
                                    <a
                                        href={selectedMember.linkedin}
                                        className="flex items-center gap-2 bg-bloom-primary text-white px-4 py-2 rounded-xl hover:bg-white hover:text-bloom-primary transition-all font-medium text-sm"
                                    >
                                        <Linkedin className="w-4 h-4" />
                                        LinkedIn Profile
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
};

export default TeamSection;
