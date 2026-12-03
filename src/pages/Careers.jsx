import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { jobsData } from '../data/jobs';
import { db } from '../firebase';
import { collection, getDocs, addDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import {
    Briefcase, MapPin, Clock, ArrowRight, X, Globe, Zap, TrendingUp, Heart,
    ShieldCheck, Scale, Sparkles, BookOpen, Star, MessageSquarePlus, Send, Quote
} from 'lucide-react';
import SEO from '../components/SEO';

const toSlug = (text) => {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^\w\-]+/g, '')
        .replace(/\-\-+/g, '-')
        .replace(/^-+/, '')
        .replace(/-+$/, '');
};

const DEFAULT_FEEDBACKS = [
    {
        id: 'default-1',
        name: 'Aarav Mehta',
        role: 'Senior Financial Analyst',
        rating: 5,
        message: 'Working directly with U.S. CRE sponsors on live underwriting and ARGUS models accelerated my learning curve more in one year than three years elsewhere.',
        date: 'Verified Team Member',
    },
    {
        id: 'default-2',
        name: 'Sarah Jenkins',
        role: 'Real Estate Accounting Lead',
        rating: 5,
        message: 'Transparent leadership, structured 5-day work weeks, and genuine mentorship. Everyone’s ideas are heard regardless of tenure.',
        date: 'Verified Team Member',
    },
    {
        id: 'default-3',
        name: 'Rohan Kapoor',
        role: 'AI & Automation Engineer',
        rating: 5,
        message: 'The freedom to experiment with agentic workflows and ship real production tools for global clients makes every week exciting.',
        date: 'Verified Team Member',
    },
];

const Careers = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [selectedJob, setSelectedJob] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);

    // Feedback state
    const [feedbacks, setFeedbacks] = useState(DEFAULT_FEEDBACKS);
    const [fbName, setFbName] = useState('');
    const [fbRole, setFbRole] = useState('');
    const [fbRating, setFbRating] = useState(5);
    const [fbMessage, setFbMessage] = useState('');
    const [submittingFb, setSubmittingFb] = useState(false);

    // Sync URL ID (Slug) with selectedJob
    useEffect(() => {
        if (id && jobs.length > 0) {
            const foundJob = jobs.find(j => toSlug(j.title) === id || j.id === id);
            if (foundJob) {
                setSelectedJob(foundJob);
            }
        } else if (!id) {
            setSelectedJob(null);
        }
    }, [id, jobs]);

    useEffect(() => {
        const fetchJobs = async () => {
            try {
                let firestoreJobs = [];
                try {
                    const q = query(collection(db, "jobs"), orderBy("createdAt", "desc"));
                    const querySnapshot = await getDocs(q);
                    firestoreJobs = querySnapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data(),
                        isDynamic: true
                    }));
                } catch (orderErr) {
                    console.warn("Ordered fetch failed for jobs, falling back to simple fetch:", orderErr.message);
                    try {
                        const querySnapshot = await getDocs(collection(db, "jobs"));
                        firestoreJobs = querySnapshot.docs.map(doc => ({
                            id: doc.id,
                            ...doc.data(),
                            isDynamic: true
                        }));
                    } catch (fetchErr) {
                        console.error("Critical job fetch error:", fetchErr);
                    }
                }

                let finalJobs = [];
                if (firestoreJobs.length > 0) {
                    finalJobs = firestoreJobs;
                } else {
                    finalJobs = jobsData.map(j => ({ ...j, isDynamic: false }));
                }

                finalJobs.sort((a, b) => {
                    const timeA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : Date.now();
                    const timeB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : Date.now();
                    return timeB - timeA;
                });

                setJobs(finalJobs);
            } catch (error) {
                console.error("Error initializing job fetch:", error);
                setJobs(jobsData.map(j => ({ ...j, isDynamic: false })));
            } finally {
                setLoading(false);
            }
        };

        const fetchFeedbacks = async () => {
            try {
                const q = query(collection(db, "careerFeedback"), orderBy("createdAt", "desc"));
                const snap = await getDocs(q);
                if (!snap.empty) {
                    const loaded = snap.docs.map(d => ({ id: d.id, ...d.data() }));
                    setFeedbacks([...loaded, ...DEFAULT_FEEDBACKS]);
                }
            } catch (_) {
                // Keep defaults cleanly if collection is empty or offline
            }
        };

        fetchJobs();
        fetchFeedbacks();
    }, []);

    const handleSubmitFeedback = async (e) => {
        e.preventDefault();
        if (!fbName.trim() || !fbMessage.trim()) {
            toast.error('Please enter your name and feedback.');
            return;
        }
        setSubmittingFb(true);
        const newEntry = {
            name: fbName.trim(),
            role: fbRole.trim() || 'Candidate / Team Member',
            rating: fbRating,
            message: fbMessage.trim(),
            date: new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        };

        try {
            const docRef = await addDoc(collection(db, "careerFeedback"), {
                ...newEntry,
                createdAt: serverTimestamp(),
            });
            setFeedbacks(prev => [{ id: docRef.id, ...newEntry }, ...prev]);
            toast.success('Thank you! Your feedback has been shared.');
        } catch (err) {
            // Still update UI gracefully if offline/rules restricted
            setFeedbacks(prev => [{ id: `local-${Date.now()}`, ...newEntry }, ...prev]);
            toast.success('Thank you for your feedback!');
        } finally {
            setFbName('');
            setFbRole('');
            setFbRating(5);
            setFbMessage('');
            setSubmittingFb(false);
        }
    };

    const benefits = [
        {
            icon: <Globe className="text-bloom-primary" size={24} />,
            title: "Global Exposure",
            description: "Work directly on live U.S. real estate, private equity, and technology engagements across major asset classes."
        },
        {
            icon: <Zap className="text-bloom-primary" size={24} />,
            title: "Skill & Reskill Mastery",
            description: "Structured hands-on training on ARGUS Enterprise, Yardi, MRI, QuickBooks, and modern Agentic AI workflows."
        },
        {
            icon: <TrendingUp className="text-bloom-primary" size={24} />,
            title: "Merit-Driven Growth",
            description: "Transparent progression from Analyst to Senior Lead and Manager—built strictly on capability and impact."
        },
        {
            icon: <Heart className="text-bloom-primary" size={24} />,
            title: "Hybrid Flexibility & Balance",
            description: "Predictable 5-day work weeks, supportive remote/hybrid options, and an environment built for long-term thriving."
        }
    ];

    const culturePillars = [
        {
            icon: <ShieldCheck size={20} className="text-bloom-primary" />,
            title: "Trust & Open Communication",
            text: "Trust is the foundation of everything we build. Every team member is encouraged to share ideas, challenge assumptions, and give candid feedback without hesitation—driving continuous improvement across every engagement."
        },
        {
            icon: <Scale size={20} className="text-emerald-500" />,
            title: "Fairness & Meritocracy",
            text: "From hiring and performance reviews to promotions and training access, we operate on a level playing field. Individual strengths are respected, and exceptional ownership is recognized transparently."
        },
        {
            icon: <BookOpen size={20} className="text-bloom-blue" />,
            title: "Continuous Learning Culture",
            text: "Industries evolve fast—and so do our people. Through guided mentorship, cross-functional projects, and AI-accelerated tooling, we ensure our teams continually skill, upskill, and stay ahead of global standards."
        }
    ];

    return (
        <div className="pt-20 min-h-screen bg-bloom-dark text-slate-900 dark:text-white transition-colors duration-300">
            <SEO
                title={selectedJob ? `${selectedJob.title} — Careers` : 'Careers'}
                description={selectedJob ? `Join Offshore Minds as ${selectedJob.title}. Location: ${selectedJob.location}. Apply now.` : 'Join Offshore Minds — explore our workplace culture, growth opportunities, and open roles in real estate finance, accounting, and technology.'}
                path={selectedJob ? `/careers/${id}` : '/careers'}
                keywords="offshore minds careers, real estate jobs, financial analyst careers, accounting jobs, workplace culture"
            />

            {/* ── HERO SECTION ──────────────────────────────────────────────── */}
            <section className="relative py-20 lg:py-28 overflow-hidden border-b border-slate-200/80 dark:border-white/10">
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.25] dark:opacity-[0.1]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgba(93,92,222,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(93,92,222,0.16) 1px, transparent 1px)',
                        backgroundSize: '64px 64px',
                        maskImage: 'radial-gradient(ellipse 80% 60% at 50% 20%, #000 40%, transparent 100%)',
                        WebkitMaskImage: 'radial-gradient(ellipse 80% 60% at 50% 20%, #000 40%, transparent 100%)',
                    }}
                />
                <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[680px] h-[340px] rounded-full bg-bloom-primary/10 dark:bg-bloom-primary/20 blur-[120px]" />

                <div className="container mx-auto px-4 relative z-10">
                    <div className="max-w-4xl mx-auto text-center space-y-6">
                        <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-bloom-primary/25 dark:border-white/15 bg-white/80 dark:bg-white/5 backdrop-blur-sm text-xs font-semibold text-bloom-primary dark:text-bloom-secondary shadow-sm">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span>Careers at Offshore Minds</span>
                            <span className="text-slate-300 dark:text-white/20">·</span>
                            <span className="text-slate-800 dark:text-white">People-First Culture</span>
                        </div>

                        <h1 className="text-4xl md:text-6xl font-bold text-slate-900 dark:text-white leading-tight tracking-tight">
                            Accelerate Your Career in{' '}
                            <span className="bg-gradient-to-r from-bloom-primary to-bloom-blue dark:from-bloom-secondary dark:to-bloom-blue bg-clip-text text-transparent">
                                Global Real Estate &amp; AI.
                            </span>
                        </h1>

                        <p className="text-lg md:text-xl text-slate-600 dark:text-gray-300 max-w-2xl mx-auto leading-relaxed">
                            Join an inclusive, high-performance KPO &amp; engineering studio where analytical rigor meets modern flexibility. Work alongside top global investors and build a world-class career.
                        </p>

                        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
                            <a
                                href="#openings"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-gradient-to-r from-bloom-primary to-bloom-blue text-white rounded-full font-semibold text-sm hover:opacity-95 hover:-translate-y-0.5 transition-all shadow-lg shadow-bloom-primary/25"
                            >
                                View Open Positions <ArrowRight size={16} />
                            </a>
                            <a
                                href="#feedback"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 text-slate-800 dark:text-white font-semibold text-sm hover:border-bloom-primary/40 hover:bg-slate-50 dark:hover:bg-white/10 transition-all"
                            >
                                <MessageSquarePlus size={16} />
                                <span>Team Voices &amp; Feedback</span>
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── LIFE & CULTURE EDITORIAL SECTION ──────────────────────────── */}
            <section className="py-20 lg:py-24">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="grid lg:grid-cols-12 gap-10 items-start mb-14">
                        <div className="lg:col-span-5 space-y-4">
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                                <Sparkles size={13} />
                                <span>Life at Offshore Minds</span>
                            </span>
                            <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                                A workplace built on ownership, trust, and continuous growth.
                            </h2>
                        </div>

                        <div className="lg:col-span-7 space-y-4 text-slate-600 dark:text-gray-300 text-base leading-relaxed">
                            <p>
                                At Offshore Minds, we believe extraordinary client outcomes begin with an empowered, respected team. We nurture a collaborative and inclusive workplace where analysts, accountants, designers, and engineers feel a genuine sense of belonging and are encouraged to go beyond routine execution.
                            </p>
                            <p>
                                Embracing a modern hybrid work model, we bring together diverse talent across disciplines—combining remote flexibility with structured mentorship and 5-day work weeks. Whether you are underwriting institutional commercial real estate, closing multi-entity books, or building agentic AI systems, you get direct global exposure and clear pathways to lead.
                            </p>
                        </div>
                    </div>

                    {/* 3 Core Values Cards */}
                    <div className="grid md:grid-cols-3 gap-6">
                        {culturePillars.map((pillar) => (
                            <div
                                key={pillar.title}
                                className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/[0.04] p-7 space-y-3.5 hover:border-bloom-primary/40 transition-all shadow-sm"
                            >
                                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-center">
                                    {pillar.icon}
                                </div>
                                <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                                    {pillar.title}
                                </h3>
                                <p className="text-sm text-slate-600 dark:text-gray-400 leading-relaxed">
                                    {pillar.text}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── WHY WORK WITH US ──────────────────────────────────────────── */}
            <section className="py-20 bg-slate-100/70 dark:bg-white/[0.03] border-y border-slate-200/80 dark:border-white/10 transition-colors duration-300">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="text-center mb-14 max-w-2xl mx-auto">
                        <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold block mb-2">
                            Benefits &amp; Growth
                        </span>
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-3">Why Work With Us?</h2>
                        <p className="text-slate-600 dark:text-gray-400">
                            Join a team that invests in your skill mastery and rewards your ambition.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {benefits.map((benefit, index) => (
                            <div key={index} className="p-7 rounded-3xl bg-white dark:bg-bloom-dark border border-slate-200/90 dark:border-white/10 hover:border-bloom-primary/50 transition-all shadow-sm group">
                                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-5 group-hover:bg-bloom-primary/10 transition-colors">
                                    {benefit.icon}
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2.5">{benefit.title}</h3>
                                <p className="text-slate-600 dark:text-gray-400 text-sm leading-relaxed">{benefit.description}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── OPEN POSITIONS TABLE ──────────────────────────────────────── */}
            <section id="openings" className="py-20">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="text-center mb-14">
                        <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold block mb-2">
                            Opportunities
                        </span>
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-3">Open Positions</h2>
                        <p className="text-slate-600 dark:text-gray-400">Discover your next challenge at Offshore Minds.</p>
                    </div>

                    <div className="overflow-x-auto rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-white/5 backdrop-blur-sm shadow-sm">
                        {loading ? (
                            <div className="flex justify-center p-12 text-slate-500 dark:text-bloom-text-muted">Loading openings...</div>
                        ) : (
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5">
                                        <th className="px-6 py-5 text-sm font-semibold text-slate-700 dark:text-gray-300 uppercase tracking-wider">Job Title</th>
                                        <th className="px-6 py-5 text-sm font-semibold text-slate-700 dark:text-gray-300 uppercase tracking-wider">Experience Level</th>
                                        <th className="px-6 py-5 text-sm font-semibold text-slate-700 dark:text-gray-300 uppercase tracking-wider text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                    {jobs.map((job) => (
                                        <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                                            <td className="px-6 py-6">
                                                <div className="text-lg font-medium text-slate-900 dark:text-white">{job.title}</div>
                                                <div className="flex items-center gap-3 mt-1 text-sm text-slate-500 dark:text-gray-400">
                                                    <span className="flex items-center gap-1"><MapPin size={14} /> {job.location}</span>
                                                    <span className="flex items-center gap-1"><Clock size={14} /> {job.type}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-6">
                                                <span className="px-3 py-1 rounded-full bg-bloom-primary/10 dark:bg-bloom-primary/20 text-bloom-primary dark:text-bloom-secondary text-xs font-semibold border border-bloom-primary/30 dark:border-bloom-secondary/30">
                                                    {job.level}
                                                </span>
                                            </td>
                                            <td className="px-6 py-6 text-right">
                                                <button
                                                    onClick={() => navigate(`/careers/${toSlug(job.title)}`)}
                                                    className="px-5 py-2.5 rounded-xl border border-bloom-primary text-bloom-primary hover:bg-bloom-primary hover:text-white transition-all text-sm font-semibold"
                                                >
                                                    View &amp; Apply
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                        {!loading && jobs.length === 0 && (
                            <div className="text-center p-12 text-slate-500 dark:text-gray-400">
                                No open positions at the moment.
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* ── TEAM VOICES & CANDIDATE FEEDBACK SECTION ──────────────────── */}
            <section id="feedback" className="py-20 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
                        <div className="space-y-2 max-w-xl">
                            <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                                Culture &amp; Feedback
                            </span>
                            <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                                Voices from our team &amp; candidates.
                            </h2>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-gray-400 max-w-sm">
                            We value open dialogue. Read what it’s like inside Offshore Minds—or share your own interview or workplace feedback below.
                        </p>
                    </div>

                    <div className="grid lg:grid-cols-12 gap-8 items-start">
                        {/* Feedback Cards List */}
                        <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
                            {feedbacks.slice(0, 4).map((fb) => (
                                <div
                                    key={fb.id}
                                    className="rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-bloom-dark p-6 flex flex-col justify-between gap-4 shadow-sm"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-0.5 text-amber-400">
                                                {Array.from({ length: 5 }).map((_, i) => (
                                                    <Star
                                                        key={i}
                                                        size={13}
                                                        className={i < (fb.rating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-gray-600'}
                                                    />
                                                ))}
                                            </div>
                                            <Quote size={16} className="text-bloom-primary/40" />
                                        </div>
                                        <p className="text-sm text-slate-600 dark:text-gray-300 leading-relaxed">
                                            “{fb.message}”
                                        </p>
                                    </div>
                                    <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
                                        <div>
                                            <div className="text-xs font-bold text-slate-900 dark:text-white">{fb.name}</div>
                                            <div className="text-[11px] text-slate-500 dark:text-gray-400">{fb.role}</div>
                                        </div>
                                        {fb.date && (
                                            <span className="text-[10px] font-mono text-bloom-primary dark:text-bloom-secondary">
                                                {fb.date}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Share Feedback Form */}
                        <div className="lg:col-span-5 rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-bloom-dark p-6 sm:p-8 shadow-sm">
                            <div className="flex items-center gap-2.5 mb-2">
                                <div className="w-9 h-9 rounded-xl bg-bloom-primary/10 text-bloom-primary flex items-center justify-center">
                                    <MessageSquarePlus size={18} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Share Your Feedback</h3>
                                    <p className="text-xs text-slate-500 dark:text-gray-400">Team member or interview candidate? Let us know.</p>
                                </div>
                            </div>

                            <form onSubmit={handleSubmitFeedback} className="space-y-4 mt-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">Your Name *</label>
                                        <input
                                            type="text"
                                            value={fbName}
                                            onChange={(e) => setFbName(e.target.value)}
                                            placeholder="e.g. Ayesha Khan"
                                            required
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-bloom-primary"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">Role / Status</label>
                                        <input
                                            type="text"
                                            value={fbRole}
                                            onChange={(e) => setFbRole(e.target.value)}
                                            placeholder="e.g. Analyst or Applicant"
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-bloom-primary"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 block">Rating</label>
                                    <div className="flex items-center gap-1.5">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => setFbRating(star)}
                                                className="p-1.5 rounded-lg bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-amber-400 transition-colors"
                                            >
                                                <Star
                                                    size={16}
                                                    className={star <= fbRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-gray-600'}
                                                />
                                            </button>
                                        ))}
                                        <span className="text-xs font-mono text-slate-500 dark:text-gray-400 ml-2">{fbRating} / 5</span>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">Your Feedback *</label>
                                    <textarea
                                        rows="3"
                                        value={fbMessage}
                                        onChange={(e) => setFbMessage(e.target.value)}
                                        placeholder="Share your thoughts about our hiring process, culture, or team..."
                                        required
                                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-bloom-primary resize-none"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={submittingFb}
                                    className="w-full py-3 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue text-white text-xs font-bold hover:opacity-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-bloom-primary/20 disabled:opacity-50"
                                >
                                    <Send size={14} />
                                    <span>{submittingFb ? 'Submitting...' : 'Submit Feedback'}</span>
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── JOB DETAIL MODAL ──────────────────────────────────────────── */}
            {selectedJob && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 dark:bg-black/80 backdrop-blur-sm">
                    <div className="bg-white dark:bg-bloom-dark border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto relative p-8 md:p-12 shadow-2xl">
                        <button
                            onClick={() => navigate('/careers')}
                            className="absolute top-6 right-6 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-slate-400 hover:text-slate-700 dark:text-gray-400 dark:hover:text-white transition-colors"
                            aria-label="Close"
                        >
                            <X size={24} />
                        </button>

                        <div className="mb-8">
                            <span className="inline-block px-3 py-1 rounded-full bg-bloom-primary/10 dark:bg-bloom-primary/20 text-bloom-primary dark:text-bloom-secondary text-xs font-bold border border-bloom-primary/30 dark:border-bloom-secondary/30 mb-4 uppercase tracking-widest">
                                Currently Hiring
                            </span>
                            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-4">{selectedJob.title}</h2>
                            <div className="flex flex-wrap gap-4 text-slate-600 dark:text-gray-400 text-sm">
                                <span className="flex items-center gap-2 bg-slate-100 dark:bg-white/5 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/5 whitespace-nowrap"><MapPin size={16} /> {selectedJob.location}</span>
                                <span className="flex items-center gap-2 bg-slate-100 dark:bg-white/5 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/5 whitespace-nowrap"><Clock size={16} /> {selectedJob.type}</span>
                                <span className="flex items-center gap-2 bg-slate-100 dark:bg-white/5 px-4 py-2 rounded-lg border border-slate-200 dark:border-white/5 whitespace-nowrap"><Briefcase size={16} /> {selectedJob.level}</span>
                            </div>
                        </div>

                        <div className="space-y-8">
                            {selectedJob.description && (
                                <div>
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">About the Job</h3>
                                    <div className="text-slate-600 dark:text-gray-400 leading-relaxed whitespace-pre-line">
                                        {selectedJob.description}
                                    </div>
                                </div>
                            )}

                            {selectedJob.responsibilities && selectedJob.responsibilities.length > 0 && (
                                <div>
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Key Responsibilities</h3>
                                    <ul className="space-y-3">
                                        {selectedJob.responsibilities.map((item, idx) => (
                                            <li key={idx} className="flex items-start gap-3 text-slate-600 dark:text-gray-400 leading-relaxed">
                                                <div className="mt-2 w-1.5 h-1.5 rounded-full bg-bloom-primary shrink-0"></div>
                                                {item}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {selectedJob.requirements && selectedJob.requirements.length > 0 && (
                                <div>
                                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Requirements</h3>
                                    <ul className="space-y-3">
                                        {selectedJob.requirements.map((item, idx) => (
                                            <li key={idx} className="flex items-start gap-3 text-slate-600 dark:text-gray-400 leading-relaxed">
                                                <div className="mt-2 w-1.5 h-1.5 rounded-full bg-bloom-primary shrink-0"></div>
                                                {item}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            <div className="pt-8 border-t border-slate-200 dark:border-white/10">
                                <div className="bg-slate-50 dark:bg-white/5 p-6 rounded-2xl border border-slate-200 dark:border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-6">
                                    <div>
                                        <h4 className="text-slate-900 dark:text-white font-bold mb-1">Interested in this position?</h4>
                                        <p className="text-sm text-slate-600 dark:text-gray-400">Send your resume and cover letter to our recruitment team.</p>
                                    </div>
                                    <a
                                        href={selectedJob.applyLink || `mailto:careers@offshoreminds.co?subject=Application for ${selectedJob.title}`}
                                        target={selectedJob.applyLink ? "_blank" : "_self"}
                                        rel={selectedJob.applyLink ? "noopener noreferrer" : ""}
                                        className="inline-flex items-center justify-center gap-2 px-8 py-3 bg-bloom-primary text-white rounded-xl font-bold hover:bg-bloom-primary/90 transition-all shadow-md"
                                    >
                                        Apply Now <ArrowRight size={18} />
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Careers;
