import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { jobsData } from '../data/jobs';
import { db, auth } from '../firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, addDoc, deleteDoc, doc, getDoc, setDoc, query, orderBy, serverTimestamp } from 'firebase/firestore';
import {
    Briefcase, MapPin, Clock, ArrowRight, X, Globe, Zap, TrendingUp, Heart,
    ShieldCheck, Scale, Sparkles, BookOpen, Star, MessageSquarePlus, Send, Quote,
    Check, Award, Layers, Search, Trash2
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
        tag: 'Growth & Learning',
        rating: 5,
        message: 'Working directly with U.S. CRE sponsors on live underwriting and ARGUS models accelerated my learning curve more in one year than three years elsewhere.',
        date: 'Verified Team Member',
    },
    {
        id: 'default-2',
        name: 'Sarah Jenkins',
        role: 'Real Estate Accounting Lead',
        tag: 'Work Culture',
        rating: 5,
        message: 'Transparent leadership, structured 5-day work weeks, and genuine mentorship. Everyone’s ideas are heard regardless of tenure.',
        date: 'Verified Team Member',
    },
    {
        id: 'default-3',
        name: 'Rohan Kapoor',
        role: 'AI & Automation Engineer',
        tag: 'Innovation',
        rating: 5,
        message: 'The freedom to experiment with agentic workflows and ship real production tools for global clients makes every week exciting.',
        date: 'Verified Team Member',
    },
];

const HIRING_STEPS = [
    {
        num: '01',
        duration: 'Day 1–2',
        title: 'Application & Profile Review',
        summary: 'Share your resume and portfolio. Our hiring leads personally review every application, no black-hole automated rejections.',
        highlights: ['48-hour initial response', 'Role-fit evaluation', 'Clear next-step timeline'],
    },
    {
        num: '02',
        duration: 'Day 3–5',
        title: 'Practical Domain Assessment',
        summary: 'A concise, real-world exercise tailored to your craft, whether it’s a DCF case, GL tie-out, or React/AI build.',
        highlights: ['Real-world scenario', 'Flexible submission window', 'Constructive feedback'],
    },
    {
        num: '03',
        duration: 'Day 6–8',
        title: 'Leadership & Culture Conversation',
        summary: 'Meet your future team lead to discuss career ambitions, communication style, and how you’ll collaborate with global clients.',
        highlights: ['1-on-1 interactive chat', 'Growth roadmap clarity', 'Open Q&A with leads'],
    },
    {
        num: '04',
        duration: 'Day 9–10',
        title: 'Offer & Guided Onboarding',
        summary: 'Receive a transparent offer and enter a structured 2-week onboarding bootcamp covering tools, standards, and live deal shadowing.',
        highlights: ['Competitive compensation', 'ARGUS / Yardi / AI bootcamp', 'Dedicated mentor'],
    },
];

const GROWTH_TRACKS = {
    analyst: {
        label: 'Analyst Track',
        heading: 'Your growth path from Analyst to Engagement Manager.',
        stages: [
            {
                id: 'analyst',
                level: 'Analyst',
                timeline: 'Year 0–1.5',
                focus: 'Core Mastery & Execution',
                summary: 'Build rock-solid fundamentals across live U.S. CRE deals, underwriting models, or production software modules with daily senior guidance.',
                milestones: ['Master ARGUS, CoStar, or React/AI stack', 'Zero-error deliverable checklists', 'Direct global client exposure'],
            },
            {
                id: 'senior',
                level: 'Senior Analyst',
                timeline: 'Year 1.5–3',
                focus: 'Complex Modeling & Ownership',
                summary: 'Own end-to-end client engagements, build multi-tier waterfalls or automated pipelines, and mentor incoming analysts.',
                milestones: ['Lead client calls independently', '2nd-tier QA & review authority', 'Cross-asset class specialization'],
            },
            {
                id: 'lead',
                level: 'Team Lead',
                timeline: 'Year 3–5',
                focus: 'Pod Leadership & Architecture',
                summary: 'Manage dedicated client pods, design scalable SOPs and AI-assisted workflows, and drive team performance and retention.',
                milestones: ['Manage 4–8 member delivery pods', 'Design client onboarding blueprints', 'Merit-based performance bonuses'],
            },
            {
                id: 'manager',
                level: 'Engagement Manager',
                timeline: 'Year 5+',
                focus: 'Strategic Client Partnerships',
                summary: 'Partner directly with U.S. fund sponsors, VPs, and founders to scale multi-disciplinary teams and shape firm-wide capabilities.',
                milestones: ['Executive stakeholder advisory', 'Practice & capability expansion', 'Leadership equity / profit share'],
            },
        ],
    },
    accounting: {
        label: 'Accounting Track',
        heading: 'Your growth path from Accountant to Engagement Manager.',
        stages: [
            {
                id: 'accountant',
                level: 'Accountant',
                timeline: 'Year 0–1.5',
                focus: 'Property Accounting & Month-End Close',
                summary: 'Manage day-to-day general ledger entries, AP/AR workflows, bank reconciliations, and rent roll tie-outs across U.S. real estate portfolios.',
                milestones: ['Master Yardi, MRI, AppFolio, or RealPage', 'GAAP & accrual month-end close checklists', 'CAM reconciliations & variance notes'],
            },
            {
                id: 'senior-accountant',
                level: 'Senior Accountant',
                timeline: 'Year 1.5–3',
                focus: 'Portfolio Reporting & Audit Readiness',
                summary: 'Own full-cycle financial statements, lender reporting packages, cash flow forecasting, and review workbooks prepared by junior accountants.',
                milestones: ['Lead monthly & quarterly close reviews', 'Consolidations & intercompany accounting', 'Audit & tax workpaper preparation'],
            },
            {
                id: 'lead',
                level: 'Team Lead',
                timeline: 'Year 3–5',
                focus: 'Accounting Pod Leadership',
                summary: 'Lead dedicated property accounting pods, standardize close calendars, and drive automation across multi-entity real estate portfolios.',
                milestones: ['Manage 4–8 member accounting pods', 'Controller-level client communication', 'Process automation & ERP onboarding'],
            },
            {
                id: 'manager',
                level: 'Engagement Manager',
                timeline: 'Year 5+',
                focus: 'Strategic Client Partnerships',
                summary: 'Serve as a strategic accounting partner to U.S. CFOs, Controllers, and fund sponsors, scaling finance operations and multi-pod delivery.',
                milestones: ['Executive CFO & Controller advisory', 'Practice & service-line expansion', 'Leadership equity / profit share'],
            },
        ],
    },
};

const Careers = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [selectedJob, setSelectedJob] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [jobSearch, setJobSearch] = useState('');

    // Interactive career sections
    const [activeHireStep, setActiveHireStep] = useState(0);
    const [activeTrackKey, setActiveTrackKey] = useState('analyst');
    const [activeGrowth, setActiveGrowth] = useState('analyst');

    // Feedback state & modal
    const [feedbacks, setFeedbacks] = useState(DEFAULT_FEEDBACKS);
    const [hiddenDefaultIds, setHiddenDefaultIds] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('career_hidden_default_feedbacks') || '[]');
        } catch {
            return [];
        }
    });
    const [myFeedbackIds, setMyFeedbackIds] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('career_my_feedback_ids') || '[]');
        } catch {
            return [];
        }
    });
    const [isAdmin, setIsAdmin] = useState(false);
    const [showFeedbackModal, setShowFeedbackModal] = useState(false);
    const [fbName, setFbName] = useState('');
    const [fbRole, setFbRole] = useState('');
    const [fbTag, setFbTag] = useState('Work Culture');
    const [fbRating, setFbRating] = useState(5);
    const [fbMessage, setFbMessage] = useState('');
    const [submittingFb, setSubmittingFb] = useState(false);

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

                let finalJobs = firestoreJobs.length > 0
                    ? firestoreJobs
                    : jobsData.map(j => ({ ...j, isDynamic: false }));

                finalJobs.sort((a, b) => {
                    const timeA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : Date.now();
                    const timeB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : Date.now();
                    return timeB - timeA;
                });

                setJobs(finalJobs);
            } catch (error) {
                setJobs(jobsData.map(j => ({ ...j, isDynamic: false })));
            } finally {
                setLoading(false);
            }
        };

        const fetchFeedbacks = async () => {
            let hiddenIds = [];
            try {
                hiddenIds = JSON.parse(localStorage.getItem('career_hidden_default_feedbacks') || '[]');
            } catch {
                hiddenIds = [];
            }
            try {
                const settingsSnap = await getDoc(doc(db, 'siteSettings', 'careerFeedback'));
                if (settingsSnap.exists() && Array.isArray(settingsSnap.data()?.hiddenDefaultIds)) {
                    hiddenIds = settingsSnap.data().hiddenDefaultIds;
                    localStorage.setItem('career_hidden_default_feedbacks', JSON.stringify(hiddenIds));
                }
            } catch (_) {}
            setHiddenDefaultIds(hiddenIds);

            const visibleDefaults = DEFAULT_FEEDBACKS.filter((d) => !hiddenIds.includes(d.id));
            try {
                const q = query(collection(db, "careerFeedback"), orderBy("createdAt", "desc"));
                const snap = await getDocs(q);
                const loaded = snap.empty ? [] : snap.docs.map(d => ({ id: d.id, ...d.data() }));
                setFeedbacks([...loaded, ...visibleDefaults]);
            } catch (_) {
                setFeedbacks(visibleDefaults);
            }
        };

        const unsubAuth = onAuthStateChanged(auth, (user) => {
            setIsAdmin(Boolean(user));
        });

        fetchJobs();
        fetchFeedbacks();
        return () => unsubAuth();
    }, []);

    const filteredJobs = useMemo(() => {
        const q = jobSearch.trim().toLowerCase();
        if (!q) return jobs;
        return jobs.filter(
            (j) =>
                j.title?.toLowerCase().includes(q) ||
                j.location?.toLowerCase().includes(q) ||
                j.level?.toLowerCase().includes(q)
        );
    }, [jobs, jobSearch]);

    const avgRating = useMemo(() => {
        if (!feedbacks.length) return '5.0';
        const sum = feedbacks.reduce((acc, f) => acc + (Number(f.rating) || 5), 0);
        return (sum / feedbacks.length).toFixed(1);
    }, [feedbacks]);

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
            tag: fbTag,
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
            const nextMine = [docRef.id, ...myFeedbackIds];
            setMyFeedbackIds(nextMine);
            localStorage.setItem('career_my_feedback_ids', JSON.stringify(nextMine));
            toast.success('Thank you! Your feedback has been published.');
        } catch (err) {
            const localId = `local-${Date.now()}`;
            setFeedbacks(prev => [{ id: localId, ...newEntry }, ...prev]);
            const nextMine = [localId, ...myFeedbackIds];
            setMyFeedbackIds(nextMine);
            localStorage.setItem('career_my_feedback_ids', JSON.stringify(nextMine));
            toast.success('Thank you for your feedback!');
        } finally {
            setFbName('');
            setFbRole('');
            setFbRating(5);
            setFbMessage('');
            setSubmittingFb(false);
            setShowFeedbackModal(false);
        }
    };

    const handleDeleteFeedback = async (fbId) => {
        if (!window.confirm('Remove this feedback?')) return;
        const isDefault = String(fbId).startsWith('default-');
        setFeedbacks(prev => prev.filter(item => item.id !== fbId));

        if (isDefault) {
            const nextHidden = Array.from(new Set([...hiddenDefaultIds, fbId]));
            setHiddenDefaultIds(nextHidden);
            localStorage.setItem('career_hidden_default_feedbacks', JSON.stringify(nextHidden));
            try {
                await setDoc(doc(db, 'siteSettings', 'careerFeedback'), { hiddenDefaultIds: nextHidden }, { merge: true });
            } catch (_) {}
            toast.success('Feedback removed.');
            return;
        }

        if (!String(fbId).startsWith('local-')) {
            try {
                await deleteDoc(doc(db, 'careerFeedback', fbId));
            } catch (err) {
                console.warn('Could not delete feedback from Firestore:', err?.message);
            }
        }
        const nextMine = myFeedbackIds.filter(id => id !== fbId);
        setMyFeedbackIds(nextMine);
        localStorage.setItem('career_my_feedback_ids', JSON.stringify(nextMine));
        toast.success('Feedback removed.');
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
            description: "Transparent progression from Analyst to Senior Lead and Manager, built strictly on capability and impact."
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
            text: "Trust is the foundation of everything we build. Every team member is encouraged to share ideas, challenge assumptions, and give candid feedback without hesitation - driving continuous improvement across every engagement."
        },
        {
            icon: <Scale size={20} className="text-emerald-500" />,
            title: "Fairness & Meritocracy",
            text: "From hiring and performance reviews to promotions and training access, we operate on a level playing field. Individual strengths are respected, and exceptional ownership is recognized transparently."
        },
        {
            icon: <BookOpen size={20} className="text-bloom-blue" />,
            title: "Continuous Learning Culture",
            text: "Industries evolve fast - and so do our people. Through guided mentorship, cross-functional projects, and AI-accelerated tooling, we ensure our teams continually skill, upskill, and stay ahead of global standards."
        }
    ];

    const activeStages = GROWTH_TRACKS[activeTrackKey].stages;
    const currentGrowth = activeStages.find((g) => g.id === activeGrowth) || activeStages[0];

    return (
        <div className="pt-20 min-h-screen bg-bloom-dark text-slate-900 dark:text-white transition-colors duration-300">
            <SEO
                title={selectedJob ? `${selectedJob.title} - Careers` : 'Careers'}
                description={selectedJob ? `Join Offshore Minds as ${selectedJob.title}. Location: ${selectedJob.location}. Apply now.` : 'Join Offshore Minds, explore our workplace culture, growth opportunities, and open roles in real estate finance, accounting, and technology.'}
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

                <div className="container mx-auto px-4 relative z-10 max-w-6xl">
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
                                href="#growth"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 text-slate-800 dark:text-white font-semibold text-sm hover:border-bloom-primary/40 hover:bg-slate-50 dark:hover:bg-white/10 transition-all"
                            >
                                <TrendingUp size={16} />
                                <span>Explore Growth Path</span>
                            </a>
                        </div>
                    </div>

                    {/* Quick Culture Stats Bar */}
                    <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto">
                        {[
                            { label: 'WORK WEEK', value: '5 Days', sub: 'Fixed shifts & balance' },
                            { label: 'TEAM RATING', value: `${avgRating} / 5`, sub: 'Culture & mentorship' },
                            { label: 'WORK MODEL', value: 'Hybrid', sub: 'Remote + collaborative' },
                            { label: 'HIRING SPEED', value: '10 Days', sub: 'Transparent process' },
                        ].map((stat) => (
                            <div
                                key={stat.label}
                                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] backdrop-blur-md p-4 text-center shadow-sm"
                            >
                                <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">{stat.label}</div>
                                <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{stat.value}</div>
                                <div className="text-[11px] text-slate-500 dark:text-gray-400 mt-0.5">{stat.sub}</div>
                            </div>
                        ))}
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
                                Embracing a modern hybrid work model, we bring together diverse talent across disciplines, combining remote flexibility with structured mentorship and 5-day work weeks. Whether you are underwriting institutional commercial real estate, closing multi-entity books, or building agentic AI systems, you get direct global exposure and clear pathways to lead.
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

            {/* ── INTERACTIVE CAREER GROWTH TRAJECTORY ──────────────────────── */}
            <section id="growth" className="py-20 bg-slate-100/70 dark:bg-white/[0.03] border-y border-slate-200/80 dark:border-white/10">
                <div className="container mx-auto px-4 max-w-6xl">
                    {/* Track Switcher */}
                    <div className="flex flex-wrap items-center gap-2 mb-6">
                        {Object.entries(GROWTH_TRACKS).map(([key, track]) => {
                            const isSelected = activeTrackKey === key;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => {
                                        setActiveTrackKey(key);
                                        setActiveGrowth(track.stages[0].id);
                                    }}
                                    className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all ${
                                        isSelected
                                            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-sm'
                                            : 'bg-white/80 dark:bg-white/5 text-slate-600 dark:text-gray-300 border border-slate-200 dark:border-white/10 hover:border-bloom-primary/40'
                                    }`}
                                >
                                    {track.label}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                        <div className="space-y-2 max-w-xl">
                            <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                                Career Trajectory
                            </span>
                            <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                                {GROWTH_TRACKS[activeTrackKey].heading}
                            </h2>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {GROWTH_TRACKS[activeTrackKey].stages.map((stage) => {
                                const active = stage.id === activeGrowth;
                                return (
                                    <button
                                        key={stage.id}
                                        type="button"
                                        onClick={() => setActiveGrowth(stage.id)}
                                        className={`px-4 py-2 rounded-full text-xs font-bold transition-all ${
                                            active
                                                ? 'bg-bloom-primary text-white shadow-md shadow-bloom-primary/25'
                                                : 'bg-white dark:bg-white/5 text-slate-600 dark:text-gray-300 border border-slate-200 dark:border-white/10 hover:border-bloom-primary/40'
                                        }`}
                                    >
                                        {stage.level}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <AnimatePresence mode="wait">
                        <motion.div
                            key={currentGrowth.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.2 }}
                            className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-bloom-dark p-7 sm:p-10 shadow-sm"
                        >
                            <div className="grid md:grid-cols-12 gap-8 items-center">
                                <div className="md:col-span-7 space-y-3">
                                    <div className="inline-flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary">
                                        <Award size={14} />
                                        <span>{currentGrowth.timeline} · {currentGrowth.focus}</span>
                                    </div>
                                    <h3 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                                        {currentGrowth.level}
                                    </h3>
                                    <p className="text-slate-600 dark:text-gray-300 leading-relaxed text-sm sm:text-base">
                                        {currentGrowth.summary}
                                    </p>
                                </div>
                                <div className="md:col-span-5 space-y-2.5">
                                    <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                                        Key Milestones
                                    </div>
                                    {currentGrowth.milestones.map((m) => (
                                        <div
                                            key={m}
                                            className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-gray-200 bg-slate-50 dark:bg-white/5 px-4 py-3 rounded-xl border border-slate-200/80 dark:border-white/10"
                                        >
                                            <Check size={14} className="text-emerald-500 shrink-0" />
                                            <span>{m}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    </AnimatePresence>
                </div>
            </section>

            {/* ── WHY WORK WITH US ──────────────────────────────────────────── */}
            <section className="py-20">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="text-center mb-14 max-w-2xl mx-auto">
                        <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold block mb-2">
                            Benefits &amp; Perks
                        </span>
                        <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mb-3">Why Work With Us?</h2>
                        <p className="text-slate-600 dark:text-gray-400">
                            Join a team that invests in your skill mastery and rewards your ambition.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {benefits.map((benefit, index) => (
                            <div key={index} className="p-7 rounded-3xl bg-white dark:bg-white/[0.04] border border-slate-200/90 dark:border-white/10 hover:border-bloom-primary/50 transition-all shadow-sm group">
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

            {/* ── INTERACTIVE 4-STEP HIRING PROCESS ─────────────────────────── */}
            <section className="py-20 border-y border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="max-w-xl mb-10 space-y-2">
                        <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold">
                            Hiring Process
                        </span>
                        <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                            Transparent, fast, and respectful of your time.
                        </h2>
                    </div>

                    <div className="grid lg:grid-cols-12 gap-8 items-start">
                        <div className="lg:col-span-5 space-y-2">
                            {HIRING_STEPS.map((step, idx) => {
                                const isActive = activeHireStep === idx;
                                return (
                                    <button
                                        key={step.num}
                                        type="button"
                                        onClick={() => setActiveHireStep(idx)}
                                        className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between gap-4 ${
                                            isActive
                                                ? 'bg-white dark:bg-bloom-card border-bloom-primary/40 shadow-sm'
                                                : 'border-transparent hover:bg-white/70 dark:hover:bg-white/5 text-slate-500 dark:text-gray-400'
                                        }`}
                                    >
                                        <div className="flex items-center gap-4">
                                            <span className={`font-mono text-xs font-bold ${isActive ? 'text-bloom-primary dark:text-bloom-secondary' : 'text-slate-400'}`}>
                                                {step.num}
                                            </span>
                                            <span className="font-heading font-semibold text-base text-slate-900 dark:text-white">
                                                {step.title}
                                            </span>
                                        </div>
                                        <span className={`text-[11px] font-mono px-2.5 py-0.5 rounded-full shrink-0 ${isActive ? 'bg-bloom-primary/10 text-bloom-primary dark:text-bloom-secondary' : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-gray-300'}`}>
                                            {step.duration}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="lg:col-span-7">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={HIRING_STEPS[activeHireStep].num}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.2 }}
                                    className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-bloom-card p-8 space-y-6 shadow-sm"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary">
                                            Step {HIRING_STEPS[activeHireStep].num} · {HIRING_STEPS[activeHireStep].duration}
                                        </span>
                                        <Layers size={18} className="text-bloom-primary/60" />
                                    </div>
                                    <h3 className="font-heading text-2xl font-bold text-slate-900 dark:text-white">
                                        {HIRING_STEPS[activeHireStep].title}
                                    </h3>
                                    <p className="text-slate-600 dark:text-gray-300 leading-relaxed">
                                        {HIRING_STEPS[activeHireStep].summary}
                                    </p>
                                    <div className="pt-4 border-t border-slate-100 dark:border-white/10 grid sm:grid-cols-3 gap-2.5">
                                        {HIRING_STEPS[activeHireStep].highlights.map((h) => (
                                            <div key={h} className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-gray-200 bg-slate-50 dark:bg-white/5 px-3 py-2.5 rounded-xl border border-slate-200/70 dark:border-white/10">
                                                <Check size={13} className="text-emerald-500 shrink-0" />
                                                <span>{h}</span>
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── OPEN POSITIONS TABLE ──────────────────────────────────────── */}
            <section id="openings" className="py-20">
                <div className="container mx-auto px-4 max-w-6xl">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                        <div>
                            <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-blue font-semibold block mb-2">
                                Opportunities
                            </span>
                            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-white">Open Positions</h2>
                        </div>
                        <div className="relative w-full md:w-80">
                            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                            <input
                                type="text"
                                value={jobSearch}
                                onChange={(e) => setJobSearch(e.target.value)}
                                placeholder="Search roles, level, location..."
                                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/15 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-bloom-primary"
                            />
                        </div>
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
                                    {filteredJobs.map((job) => (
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
                        {!loading && filteredJobs.length === 0 && (
                            <div className="text-center p-12 text-slate-500 dark:text-gray-400">
                                No matching open positions found.
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* ── REDESIGNED TEAM VOICES & FEEDBACK (Clean Editorial + Modal) ── */}
            <section id="feedback" className="py-24 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02]">
                <div className="container mx-auto px-4 max-w-6xl">
                    {/* Header Row with Rating Pill + CTA Button */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                        <div className="space-y-3 max-w-xl">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold">
                                <Star size={13} className="fill-amber-400 text-amber-400" />
                                <span>{avgRating} / 5.0 · Team &amp; Candidate Voices</span>
                            </div>
                            <h2 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
                                What it feels like to build with us.
                            </h2>
                            <p className="text-sm text-slate-600 dark:text-gray-400">
                                Honest perspectives from our analysts, engineers, and interview candidates.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowFeedbackModal(true)}
                            className="shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue text-white text-xs sm:text-sm font-bold hover:opacity-95 hover:-translate-y-0.5 transition-all shadow-lg shadow-bloom-primary/25"
                        >
                            <MessageSquarePlus size={16} />
                            <span>Share Your Feedback</span>
                        </button>
                    </div>

                    {/* Clean 3-Column Editorial Review Cards */}
                    <div className="grid md:grid-cols-3 gap-6">
                        {feedbacks.slice(0, 6).map((fb) => (
                            <div
                                key={fb.id}
                                className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-bloom-dark p-7 flex flex-col justify-between gap-6 hover:border-bloom-primary/40 transition-all shadow-sm"
                            >
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-0.5">
                                            {Array.from({ length: 5 }).map((_, i) => (
                                                <Star
                                                    key={i}
                                                    size={14}
                                                    className={i < (fb.rating || 5) ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-gray-700'}
                                                />
                                            ))}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {fb.tag && (
                                                <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-bloom-primary/10 text-bloom-primary dark:text-bloom-secondary font-semibold">
                                                    {fb.tag}
                                                </span>
                                            )}
                                            {(isAdmin || myFeedbackIds.includes(fb.id)) && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteFeedback(fb.id)}
                                                    title="Remove feedback"
                                                    aria-label="Remove feedback"
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <p className="text-sm text-slate-700 dark:text-gray-300 leading-relaxed">
                                        “{fb.message}”
                                    </p>
                                </div>

                                <div className="pt-4 border-t border-slate-100 dark:border-white/10 flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-full bg-gradient-to-br from-bloom-primary to-bloom-blue text-white flex items-center justify-center font-bold text-xs shrink-0">
                                        {(fb.name || 'U').charAt(0).toUpperCase()}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{fb.name}</div>
                                        <div className="text-[11px] text-slate-500 dark:text-gray-400 truncate">{fb.role}</div>
                                    </div>
                                    <Quote size={16} className="text-slate-200 dark:text-white/10 shrink-0" />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── FEEDBACK MODAL ────────────────────────────────────────────── */}
            {showFeedbackModal && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
                    onClick={() => setShowFeedbackModal(false)}
                >
                    <div
                        className="relative w-full max-w-lg rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-bloom-dark p-7 sm:p-8 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            onClick={() => setShowFeedbackModal(false)}
                            className="absolute top-5 right-5 p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                        >
                            <X size={18} />
                        </button>

                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 rounded-2xl bg-bloom-primary/10 text-bloom-primary flex items-center justify-center">
                                <MessageSquarePlus size={20} />
                            </div>
                            <div>
                                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Share Your Feedback</h3>
                                <p className="text-xs text-slate-500 dark:text-gray-400">Your voice helps us keep raising the bar.</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmitFeedback} className="space-y-4">
                            <div className="grid sm:grid-cols-2 gap-3">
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
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1 block">Role / Applicant</label>
                                    <input
                                        type="text"
                                        value={fbRole}
                                        onChange={(e) => setFbRole(e.target.value)}
                                        placeholder="e.g. Analyst or Candidate"
                                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-bloom-primary"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-gray-400 mb-1.5 block">Topic</label>
                                <div className="flex flex-wrap gap-1.5">
                                    {['Work Culture', 'Interview Experience', 'Growth & Learning', 'Leadership'].map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={() => setFbTag(t)}
                                            className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                                                fbTag === t
                                                    ? 'bg-bloom-primary text-white'
                                                    : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-gray-300 border border-slate-200 dark:border-white/10'
                                            }`}
                                        >
                                            {t}
                                        </button>
                                    ))}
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
                                            className="p-1.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-amber-400 transition-colors"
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
                                    placeholder="Share your honest experience..."
                                    required
                                    className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-bloom-primary resize-none"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={submittingFb}
                                className="w-full py-3 rounded-full bg-gradient-to-r from-bloom-primary to-bloom-blue text-white text-xs font-bold hover:opacity-95 transition-all flex items-center justify-center gap-2 shadow-lg shadow-bloom-primary/25 disabled:opacity-50"
                            >
                                <Send size={14} />
                                <span>{submittingFb ? 'Publishing...' : 'Publish Feedback'}</span>
                            </button>
                        </form>
                    </div>
                </div>
            )}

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
