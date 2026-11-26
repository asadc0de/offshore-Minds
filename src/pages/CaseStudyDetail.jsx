import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
    ArrowLeft, MapPin, Building2, Clock, CheckCircle, Share2,
    Download, Video, Volume2, Maximize, DollarSign, Building, MapPinHouse
} from 'lucide-react';
import Reveal from '../components/common/Reveal';
import { caseStudiesData } from '../data/caseStudies';
import SEO from '../components/SEO';
import { useTheme } from '../context/ThemeContext';

const CaseStudyDetail = () => {
    const { id } = useParams();
    const [study, setStudy] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isReading, setIsReading] = useState(false);
    const [showVideoModal, setShowVideoModal] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const { setTheme } = useTheme();

    // ── force light theme for reading, restore dark on leave ────────────────
    useEffect(() => {
        setTheme('light');
        return () => setTheme('dark');
    }, [setTheme]);

    // Icon mapping for metrics with light/dark contrast
    const getMetricIcon = (iconName) => {
        const cls = "text-bloom-primary dark:text-white";
        switch (iconName) {
            case 'Maximize': return <Maximize className={cls} size={28} />;
            case 'DollarSign': return <DollarSign className={cls} size={28} />;
            case 'Building': return <Building className={cls} size={28} />;
            case 'Building2': return <Building2 className={cls} size={28} />;
            case 'Clock': return <Clock className={cls} size={28} />;
            case 'CheckCircle': return <CheckCircle className={cls} size={28} />;
            case 'MapPin': return <MapPin className={cls} size={28} />;
            default: return <CheckCircle className={cls} size={28} />;
        }
    };

    useEffect(() => {
        // Find study by ID or title-slug
        const foundStudy = caseStudiesData.find(s =>
            s.id.toString() === id || s.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') === id
        );

        setStudy(foundStudy);
        setLoading(false);
    }, [id]);

    // Share functionality
    const handleShare = async () => {
        const shareData = {
            title: study.title,
            text: `Check out this case study: ${study.title}`,
            url: window.location.href
        };

        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else {
                // Fallback: Copy to clipboard
                await navigator.clipboard.writeText(window.location.href);
                alert('Link copied to clipboard!');
            }
        } catch (err) {
            console.log('Error sharing:', err);
        }
    };

    // Download functionality
    const handleDownload = async () => {
        if (study.downloadLink) {
            setIsDownloading(true);
            let url = study.downloadLink;

            // Handle Google Sheets/Drive with fallback navigation
            if (url.includes('docs.google.com/spreadsheets') || url.includes('drive.google.com')) {
                if (url.includes('docs.google.com/spreadsheets')) {
                    url = url.replace(/\/edit.*$/, '/export?format=xlsx');
                } else if (url.includes('drive.google.com')) {
                    const match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
                    const fileId = match ? match[1] : null;
                    if (fileId) {
                        url = `https://drive.google.com/uc?export=download&id=${fileId}`;
                    }
                }
                window.location.href = url;
                return;
            }

            // For local assets, use fetch + blob to force download
            try {
                const response = await fetch(url);
                if (!response.ok) throw new Error('Network response was not ok');
                const blob = await response.blob();
                const blobUrl = window.URL.createObjectURL(blob);

                const link = document.createElement('a');
                link.href = blobUrl;
                const fileName = study.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '.pdf';
                link.setAttribute('download', fileName);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.URL.revokeObjectURL(blobUrl);
            } catch (err) {
                console.error("Local download failed:", err);
                // Final fallback
                window.open(url, '_blank');
            } finally {
                setIsDownloading(false);
            }
            return;
        }

        // Fallback: Create a formatted text document
        const content = `
${study.title}
${'='.repeat(study.title.length)}

Category: ${study.category}
Location: ${study.location}

THE CHALLENGE
-------------
${study.challenge}

OUR SOLUTION
------------
${study.solution}

KEY RESULTS
-----------
${study.results.map((result, i) => `${i + 1}. ${result}`).join('\n')}

---
Downloaded from: ${window.location.href}
        `;

        const blob = new Blob([content], { type: 'text/plain' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${study.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-case-study.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    };

    // Voice/Read Aloud functionality
    const handleVoice = () => {
        if (isReading) {
            if (study.audioLink) {
                const audio = document.getElementById('case-study-audio');
                audio.pause();
            } else {
                window.speechSynthesis.cancel();
            }
            setIsReading(false);
            return;
        }

        if (study.audioLink) {
            let audioSrc = study.audioLink;

            // Handle Google Drive file links for direct playback
            if (audioSrc.includes('drive.google.com')) {
                const match = audioSrc.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
                const fileId = match ? match[1] : null;

                if (fileId) {
                    audioSrc = `https://drive.google.com/uc?export=download&id=${fileId}`;
                } else if (audioSrc.includes('folders/')) {
                    // Folders still need to be opened in a new tab
                    window.open(audioSrc, '_blank');
                    return;
                }
            }

            let audio = document.getElementById('case-study-audio');
            if (!audio) {
                audio = document.createElement('audio');
                audio.id = 'case-study-audio';
                audio.style.display = 'none';
                document.body.appendChild(audio);
            }
            audio.src = audioSrc;
            audio.onended = () => setIsReading(false);
            audio.onerror = () => {
                console.error("Audio playback failed. Falling back to speech synthesis.");
                // If direct playback fails (e.g. folder or restriction), fall back or notify
                window.open(study.audioLink, '_blank');
                setIsReading(false);
            };
            audio.play().catch(err => {
                console.error("Audio play error:", err);
                window.open(study.audioLink, '_blank');
                setIsReading(false);
            });
            setIsReading(true);
        } else {
            const text = `
                ${study.title}. 
                The Challenge: ${study.challenge}. 
                Our Solution: ${study.solution}. 
                Key Results: ${study.results.join('. ')}.
            `;
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 0.9;
            utterance.pitch = 1;
            utterance.onend = () => setIsReading(false);
            window.speechSynthesis.speak(utterance);
            setIsReading(true);
        }
    };

    // Cleanup speech on unmount
    useEffect(() => {
        return () => {
            window.speechSynthesis.cancel();
        };
    }, []);

    if (loading) {
        return (
            <div className="min-h-screen bg-white dark:bg-bloom-dark" />
        );
    }

    if (!study) {
        return (
            <div className="min-h-screen bg-white dark:bg-bloom-dark flex flex-col items-center justify-center text-slate-900 dark:text-white p-4">
                <h2 className="text-2xl font-bold mb-4 text-center">Case Study Not Found</h2>
                <Link to="/case-studies" className="text-bloom-primary hover:underline flex items-center gap-2">
                    <ArrowLeft size={18} /> Back to Case Studies
                </Link>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-bloom-dark min-h-screen text-slate-900 dark:text-white pt-24 pb-20 transition-colors duration-300">
            <SEO
                title={study.title}
                description={study.atGlance || study.challenge}
                path={`/case-studies/${study.id}`}
                keywords={study.keywords ? study.keywords.join(', ') : 'case study, real estate modeling'}
                schema={{
                    "@context": "https://schema.org",
                    "@type": "Article",
                    "headline": study.title,
                    "description": study.atGlance || study.challenge,
                    "publisher": { "@type": "Organization", "name": "Offshore Minds" },
                    "url": `https://offshoreminds.com/case-studies/${study.id}`
                }}
            />
            {/* Hero Architectural Banner */}
            <div className="w-full h-[340px] sm:h-[420px] md:h-[480px] relative overflow-hidden bg-gradient-to-br from-slate-100 via-slate-50 to-indigo-50 dark:bg-slate-950 dark:from-slate-950 dark:via-slate-950 dark:to-slate-950">
                <img
                    src={study.image}
                    alt={study.title}
                    className="w-full h-full object-cover opacity-90 dark:opacity-50 scale-105"
                />
                {/* Light theme: sophisticated gradient with warm tones */}
                <div className="absolute inset-0 bg-gradient-to-t from-white/95 via-white/30 to-transparent dark:from-slate-950/90 dark:via-slate-950/40 dark:to-slate-950/20"></div>
                {/* Secondary directional gradient for depth */}
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/10 via-transparent to-purple-600/5 dark:from-transparent dark:via-transparent dark:to-transparent"></div>
                {/* Ambient primary orb */}
                <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-bloom-primary/10 dark:bg-bloom-primary/20 blur-[120px] rounded-full pointer-events-none"></div>
                {/* Light theme: subtle bottom accent line */}
                <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-bloom-primary/30 to-transparent dark:via-bloom-primary/20"></div>
            </div>

            {/* Elevated Hero Card (Overlapping Banner for 100% Contrast & Polish) */}
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-5xl -mt-28 sm:-mt-36 md:-mt-44 relative z-20">
                <Reveal>
                    <div className="bg-white dark:bg-bloom-dark/95 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 sm:p-10 md:p-12 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.12)] dark:shadow-2xl text-left ring-1 ring-slate-900/[0.04] dark:ring-white/[0.06]">
                        {/* Top Eyebrow Row */}
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                            <Link
                                to="/case-studies"
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 dark:text-bloom-text-muted hover:text-bloom-primary transition-colors uppercase tracking-wider"
                            >
                                <ArrowLeft size={14} /> Back to Case Studies
                            </Link>
                            <span className="bg-gradient-to-r from-bloom-primary/10 to-indigo-500/10 dark:from-bloom-primary/10 dark:to-bloom-primary/10 text-bloom-primary px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border border-bloom-primary/20">
                                {study.category}
                            </span>
                        </div>

                        {/* Case Study Title */}
                        <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-[2.75rem] font-black text-slate-900 dark:text-white leading-[1.15] tracking-tight mb-6">
                            {study.title}
                        </h1>

                        {/* Quick Study Metadata Strip */}
                        <div className="flex flex-wrap items-center gap-5 sm:gap-8 pt-5 border-t border-slate-200/80 dark:border-white/10 text-xs sm:text-sm text-slate-500 dark:text-slate-300">
                            <div className="inline-flex items-center gap-2 font-semibold">
                                <div className="w-8 h-8 rounded-lg bg-bloom-blue/10 dark:bg-bloom-blue/20 flex items-center justify-center">
                                    <MapPin size={15} className="text-bloom-blue" />
                                </div>
                                <span>{study.location}</span>
                            </div>
                            <div className="inline-flex items-center gap-2 font-semibold">
                                <div className="w-8 h-8 rounded-lg bg-bloom-primary/10 dark:bg-bloom-primary/20 flex items-center justify-center">
                                    <Building2 size={15} className="text-bloom-primary" />
                                </div>
                                <span>Real Estate Finance</span>
                            </div>
                            <div className="inline-flex items-center gap-2 font-semibold">
                                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 flex items-center justify-center">
                                    <Clock size={15} className="text-emerald-500" />
                                </div>
                                <span>Completed 2024</span>
                            </div>
                        </div>
                    </div>
                </Reveal>
            </div>

            <div className="container mx-auto px-4 mt-8 sm:mt-10 max-w-5xl">
                <div className="grid lg:grid-cols-3 gap-12 text-left">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-12">
                        {study.atGlance && (
                            <Reveal delay={200}>
                                <div className="bg-bloom-blue/5 border border-bloom-blue/20 rounded-3xl p-8 md:p-12 backdrop-blur-sm">
                                    <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-bloom-blue">
                                        <CheckCircle /> At a Glance
                                    </h2>
                                    <p className="text-slate-600 dark:text-gray-300 text-lg leading-relaxed">
                                        {study.atGlance}
                                    </p>
                                </div>
                            </Reveal>
                        )}

                        <Reveal delay={300}>
                            <div className="bg-white dark:bg-white/5 border border-slate-200/90 dark:border-white/10 rounded-3xl p-8 md:p-12 backdrop-blur-sm shadow-sm dark:shadow-none">
                                <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-slate-900 dark:text-white">
                                    <Clock className="text-red-400" /> The Challenge
                                </h2>
                                <p className="text-slate-600 dark:text-gray-300 text-lg leading-relaxed">
                                    {study.challenge}
                                </p>
                            </div>
                        </Reveal>

                        <Reveal delay={400}>
                            <div className="bg-bloom-primary/5 border border-bloom-primary/20 rounded-3xl p-8 md:p-12 backdrop-blur-sm">
                                <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-bloom-primary">
                                    <Building2 /> Our Solution
                                </h2>
                                <p className="text-slate-600 dark:text-gray-300 text-lg leading-relaxed">
                                    {study.solution}
                                </p>
                            </div>
                        </Reveal>

                        {study.benefits && (
                            <Reveal delay={450}>
                                <div className="bg-bloom-secondary/5 border border-bloom-secondary/20 rounded-3xl p-8 md:p-12 backdrop-blur-sm">
                                    <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-bloom-secondary">
                                        <CheckCircle /> Key Benefits
                                    </h2>
                                    <ul className="space-y-4">
                                        {study.benefits.map((benefit, idx) => (
                                            <li key={idx} className="flex items-start gap-4">
                                                <div className="w-1.5 h-1.5 rounded-full bg-bloom-secondary mt-2.5 shrink-0" />
                                                <span className="text-slate-600 dark:text-gray-300 text-lg leading-relaxed">{benefit}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </Reveal>
                        )}

                        <Reveal delay={500}>
                            <div className="bg-white dark:bg-white/5 border border-slate-200/90 dark:border-white/10 rounded-3xl p-8 md:p-12 backdrop-blur-sm shadow-sm dark:shadow-none">
                                <h2 className="text-2xl font-bold mb-10 text-slate-900 dark:text-white">Key Metrics</h2>
                                <div className="grid grid-cols-3 gap-6 md:gap-8">
                                    {(study.keyMetrics || []).map((metric, idx) => (
                                        <div key={idx} className="flex flex-col items-center text-center group">
                                            <div className="w-12 h-12 flex items-center justify-center bg-bloom-primary/10 dark:bg-white/10 rounded-xl group-hover:bg-bloom-primary/20 transition-colors mb-3">
                                                {getMetricIcon(metric.icon)}
                                            </div>
                                            <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-tight">
                                                {metric.value}
                                            </div>
                                            <div className="text-slate-500 dark:text-gray-400 text-xs sm:text-sm mt-1">
                                                {metric.label}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </Reveal>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-8">
                        <div className="bg-white dark:bg-white/5 border border-slate-200/90 dark:border-white/10 rounded-3xl p-8 md:p-10 sticky top-32 shadow-sm dark:shadow-none">
                            <h3 className="text-2xl font-bold mb-8 text-slate-900 dark:text-white text-left">Study Details</h3>
                            <div className="space-y-6 text-sm text-left">
                                <div className="flex flex-col gap-2 pb-5 border-b border-slate-200 dark:border-white/10">
                                    <span className="text-slate-500 dark:text-gray-400 text-xs uppercase tracking-wider">Industry</span>
                                    <span className="text-slate-900 dark:text-white font-semibold text-base">Real Estate Finance</span>
                                </div>
                                <div className="flex flex-col gap-2 pb-5 border-b border-slate-200 dark:border-white/10">
                                    <span className="text-slate-500 dark:text-gray-400 text-xs uppercase tracking-wider">Service</span>
                                    <span className="text-slate-900 dark:text-white font-semibold text-base leading-snug">{study.category}</span>
                                </div>
                                <div className="flex flex-col gap-2 pb-5">
                                    <span className="text-slate-500 dark:text-gray-400 text-xs uppercase tracking-wider">Timeline</span>
                                    <span className="text-slate-900 dark:text-white font-semibold text-base">Completed 2024</span>
                                </div>
                            </div>

                            <div className="mt-10 pt-8 border-t border-slate-200 dark:border-white/10 space-y-4">
                                <button
                                    onClick={handleShare}
                                    className="w-full py-4 px-6 bg-gradient-to-r from-bloom-primary to-purple-600 text-white font-bold rounded-2xl hover:brightness-110 hover:shadow-[0_0_20px_rgba(93,92,222,0.3)] transition-all duration-300 flex items-center justify-between group shadow-lg"
                                >
                                    <span className="flex items-center gap-2">Share Success</span>
                                    <Share2 size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                                </button>

                                <button
                                    onClick={handleDownload}
                                    disabled={isDownloading}
                                    className={`w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-bloom-blue text-white font-bold rounded-2xl hover:brightness-110 hover:shadow-[0_0_20px_rgba(37,99,235,0.3)] transition-all duration-300 flex items-center justify-between group shadow-lg ${isDownloading ? 'opacity-70 cursor-wait' : ''}`}
                                >
                                    <span className="flex items-center gap-2">
                                        {isDownloading ? 'Preparing Download...' : 'Download Study'}
                                    </span>
                                    <Download size={18} className={`${isDownloading ? 'animate-bounce' : 'group-hover:translate-y-1 transition-transform'}`} />
                                </button>

                                {/* <button
                                    onClick={() => setShowVideoModal(true)}
                                    className="w-full py-4 px-6 bg-gradient-to-r from-purple-400 to-bloom-secondary font-bold rounded-2xl hover:brightness-110 hover:shadow-[0_0_20px_rgba(192,132,252,0.3)] transition-all duration-300 flex items-center justify-between group shadow-lg text-bloom-dark"
                                >
                                    <span className="flex items-center gap-2">Watch Video</span>
                                    <Video size={18} className="group-hover:scale-110 transition-transform" />
                                </button> */}

                                <button
                                    onClick={handleVoice}
                                    className={`w-full py-4 px-6 border-2 transition-all duration-300 flex items-center justify-between gap-2 group shadow-lg rounded-2xl ${isReading
                                            ? 'bg-bloom-primary/20 border-bloom-primary text-white'
                                            : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-gray-300 hover:bg-slate-200 dark:hover:bg-white/10'
                                        }`}
                                >
                                    <span className="flex items-center gap-2">{isReading ? 'Reading...' : 'Read Aloud'}</span>
                                    <Volume2 size={18} className={`${isReading ? 'animate-pulse' : 'group-hover:scale-110 transition-transform'}`} />
                                </button>

                                <a
                                    href="https://calendly.com/gyan-offshoreminds/30min?month=2025-12"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full py-4 px-6 border-2 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white font-bold rounded-2xl hover:bg-slate-100 dark:hover:bg-white/5 hover:border-slate-300 dark:hover:border-white/20 transition-all duration-300 flex items-center justify-center group"
                                >
                                    Get Similar Results
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mt-20 pt-10 border-t border-slate-200 dark:border-white/10 flex justify-between items-center">
                    <Link to="/case-studies" className="inline-flex items-center gap-2 text-bloom-primary font-bold hover:translate-x-[-4px] transition-transform">
                        <ArrowLeft size={20} /> Back to All Case Studies
                    </Link>
                </div>
            </div>

            {/* Video Modal */}
            {showVideoModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn"
                    onClick={() => setShowVideoModal(false)}
                >
                    <div
                        className="relative w-full max-w-4xl bg-white dark:bg-bloom-dark rounded-3xl overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            onClick={() => setShowVideoModal(false)}
                            className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white font-bold text-xl transition-colors"
                        >
                            ×
                        </button>
                        <div className="aspect-video bg-black">
                            <iframe
                                className="w-full h-full"
                                src={study.videoLink || "https://www.youtube.com/embed/dQw4w9WgXcQ"}
                                title="Case Study Video"
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                            ></iframe>
                        </div>
                        <div className="p-6 bg-slate-50 dark:bg-white/5 border-t border-slate-200 dark:border-white/10">
                            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{study.title} - Video Presentation</h3>
                            <p className="text-slate-500 dark:text-gray-400 text-sm">Learn more about this successful project implementation</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CaseStudyDetail;
