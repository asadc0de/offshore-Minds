import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { collection, getDocs, deleteDoc, doc, query, orderBy, addDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db, auth } from '../../firebase';
import { signOut } from 'firebase/auth';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
    Plus, Edit2, Trash2, LogOut, Search, Eye, FileText,
    Briefcase, RefreshCw, Share2, Copy, Check, BookOpen, X, Link2,
    Layers, Globe, Zap, ArrowRight, ArrowLeft, Settings, ExternalLink, Sparkles, Palette, HelpCircle, Tags, Shield
} from 'lucide-react';
import BlogEditor from '../../components/admin/BlogEditor';
import JobEditor from '../../components/admin/JobEditor';
import PageBuilder from '../../components/admin/PageBuilder';
import CreatePageModal from '../../components/cms/CreatePageModal';
import EventManagerModal from '../../components/admin/EventManagerModal';
import PageThemeManagerModal from '../../components/admin/PageThemeManagerModal';
import FaqManagerModal from '../../components/admin/FaqManagerModal';
import CategoryManagerModal from '../../components/admin/CategoryManagerModal';
import TeamManagementModal from '../../components/admin/TeamManagementModal';
import { getAllPages, savePage, deletePage, getPageUrl } from '../../utils/pageStorage';
import defaultCover from '../../assets/cover.webp';
import { blogsData } from '../../data/blogs';
import { jobsData } from '../../data/jobs';
import { caseStudiesData } from '../../data/caseStudies';
import { generateSlug } from '../../utils/slug';

const resolveBlogImage = (img) => {
    if (!img || typeof img !== 'string') return defaultCover;
    const trimmed = img.trim();
    if (!trimmed || trimmed === 'undefined' || trimmed === 'null' || trimmed.includes('/src/assets/cover')) {
        return defaultCover;
    }
    return trimmed;
};

const Dashboard = ({ portal }) => {
    const [searchParams, setSearchParams] = useSearchParams();
    const availableTabs = portal ? [portal] : ['pages', 'blogs', 'jobs', 'case-studies'];
    const tabParam = searchParams.get('tab');
    const activeTab = portal || (tabParam && availableTabs.includes(tabParam) ? tabParam : 'pages');
    const [pages, setPages] = useState([]);
    const [blogs, setBlogs] = useState([]);
    const [jobs, setJobs] = useState([]);
    const [caseStudies, setCaseStudies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isEditing, setIsEditing] = useState(false);
    const [currentItem, setCurrentItem] = useState(null);
    const [showAccessModal, setShowAccessModal] = useState(false);
    const [showCreatePageModal, setShowCreatePageModal] = useState(false);
    const [showNavManageModal, setShowNavManageModal] = useState(false);
    const [showEventModal, setShowEventModal] = useState(false);
    const [showThemeModal, setShowThemeModal] = useState(false);
    const [showFaqModal, setShowFaqModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [showTeamModal, setShowTeamModal] = useState(false);
    const [copiedLink, setCopiedLink] = useState('');
    const navigate = useNavigate();

    // ── browser history back handling for modals ──────────────────────────────
    useEffect(() => {
        const isModalOpen = showCreatePageModal || showNavManageModal || showAccessModal || showEventModal || showThemeModal || showFaqModal || showCategoryModal || showTeamModal;
        if (!isModalOpen) return;

        window.history.pushState({ modalOpen: true }, '');

        const handlePopState = () => {
            setShowCreatePageModal(false);
            setShowNavManageModal(false);
            setShowAccessModal(false);
            setShowEventModal(false);
            setShowThemeModal(false);
            setShowFaqModal(false);
            setShowCategoryModal(false);
            setShowTeamModal(false);
        };

        window.addEventListener('popstate', handlePopState);
        return () => {
            window.removeEventListener('popstate', handlePopState);
        };
    }, [showCreatePageModal, showNavManageModal, showAccessModal, showEventModal, showThemeModal, showFaqModal, showCategoryModal, showTeamModal]);

    const closeModals = () => {
        if (window.history.state?.modalOpen) {
            window.history.back();
        } else {
            setShowCreatePageModal(false);
            setShowNavManageModal(false);
            setShowAccessModal(false);
            setShowEventModal(false);
            setShowThemeModal(false);
            setShowFaqModal(false);
            setShowCategoryModal(false);
            setShowTeamModal(false);
        }
    };

    // ── sync edit param with isEditing state ──────────────────────────────────
    useEffect(() => {
        const editParam = searchParams.get('edit');
        if (!editParam && isEditing) {
            setIsEditing(false);
            setCurrentItem(null);
            if (activeTab === 'pages') fetchPages();
            else if (activeTab === 'blogs') fetchBlogs();
            else if (activeTab === 'jobs') fetchJobs();
        }
    }, [searchParams, isEditing, activeTab]);

    const handleTabChange = (newTab) => {
        if (newTab === activeTab) return;
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            next.set('tab', newTab);
            next.delete('edit');
            next.delete('item');
            return next;
        });
    };

    // ── portal titles ──────────────────────────────────────────────────────────
    const portalConfig = {
        'pages': { title: 'CMS Visual Page Builder Portal', subtitle: 'Design, structure, and publish custom website pages.', icon: <Layers size={22} /> },
        'blogs': { title: 'Blog Publishing Portal', subtitle: 'Manage your blog articles.', icon: <FileText size={22} /> },
        'jobs': { title: 'Job Postings Portal', subtitle: 'Manage your job listings.', icon: <Briefcase size={22} /> },
        'case-studies': { title: 'Case Studies Portal', subtitle: 'Manage your case studies.', icon: <BookOpen size={22} /> },
    };
    const dashTitle = portal ? portalConfig[portal]?.title : 'Admin Dashboard';
    const dashSubtitle = portal ? portalConfig[portal]?.subtitle : 'Manage your custom pages, articles, jobs, and case studies.';

    // ── data fetchers ──────────────────────────────────────────────────────────
    const fetchPages = async () => {
        setLoading(true);
        try {
            const list = await getAllPages();
            setPages(list);
        } catch (error) {
            console.error("Error fetching pages:", error);
            setPages([]);
        } finally {
            setLoading(false);
        }
    };

    const fetchBlogs = async () => {
        setLoading(true);
        try {
            const q = query(collection(db, "blogs"), orderBy("createdAt", "desc"));
            const querySnapshot = await getDocs(q);
            const firestoreBlogs = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                isDynamic: true
            }));

            let finalBlogs = [];
            if (firestoreBlogs.length > 0) {
                finalBlogs = firestoreBlogs;
            } else {
                finalBlogs = blogsData.map(b => ({ ...b, isDynamic: false }));
            }

            setBlogs(finalBlogs);
        } catch (error) {
            console.error("Error fetching blogs:", error);
            if (error.code === 'permission-denied') {
                toast.error("Access denied. Please check your Firestore rules.");
            }
            setBlogs(blogsData.map(b => ({ ...b, isDynamic: false })));
        } finally {
            setLoading(false);
        }
    };

    const fetchJobs = async () => {
        setLoading(true);
        try {
            const q = query(collection(db, "jobs"), orderBy("createdAt", "desc"));
            const querySnapshot = await getDocs(q);
            const firestoreJobs = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                isDynamic: true
            }));

            let finalJobs = [];
            if (firestoreJobs.length > 0) {
                finalJobs = firestoreJobs;
            } else {
                finalJobs = jobsData.map(j => ({ ...j, isDynamic: false }));
            }

            setJobs(finalJobs);
        } catch (error) {
            console.error("Error fetching jobs:", error);
            if (error.code === 'permission-denied') {
                toast.error("Access denied. Please check your Firestore rules.");
            }
            setJobs(jobsData.map(j => ({ ...j, isDynamic: false })));
        } finally {
            setLoading(false);
        }
    };

    const fetchCaseStudies = () => {
        setCaseStudies(caseStudiesData.map(cs => ({ ...cs, isDynamic: false })));
        setLoading(false);
    };

    useEffect(() => {
        if (activeTab === 'pages') fetchPages();
        else if (activeTab === 'blogs') fetchBlogs();
        else if (activeTab === 'jobs') fetchJobs();
        else if (activeTab === 'case-studies') fetchCaseStudies();
    }, [activeTab]);

    const handleLogout = async () => {
        await signOut(auth);
        navigate('/blogs');
    };

    const handleDelete = async (item, collectionName) => {
        const itemType = collectionName === 'pages' ? 'page' : collectionName === 'blogs' ? 'blog' : 'job';

        if (item.isDynamic === false) {
            toast.error(`This is a sample ${itemType}. To edit or delete it, please click 'Import Data' first.`);
            return;
        }

        if (window.confirm(`Are you sure you want to delete this ${itemType}? This action cannot be undone.`)) {
            try {
                if (collectionName === 'pages') {
                    await deletePage(item.id);
                    setPages(prev => prev.filter(p => p.id !== item.id));
                } else {
                    await deleteDoc(doc(db, collectionName, item.id));
                    if (collectionName === 'blogs') {
                        setBlogs(prev => prev.filter(blog => blog.id !== item.id));
                    } else {
                        setJobs(prev => prev.filter(job => job.id !== item.id));
                    }
                }
                toast.success(`${itemType.charAt(0).toUpperCase() + itemType.slice(1)} deleted successfully!`);
            } catch (error) {
                console.error(`Error deleting ${itemType}:`, error);
                toast.error(`Failed to delete ${itemType}: ${error.message || 'Unknown error'}`);
            }
        }
    };

    const handleEdit = (item) => {
        setCurrentItem(item);
        setIsEditing(true);
        setSearchParams(prev => {
            const next = new URLSearchParams(prev);
            if (!portal) next.set('tab', activeTab);
            next.set('edit', 'true');
            if (item?.id) next.set('item', item.id);
            return next;
        });
    };

    const handleCreate = () => {
        if (activeTab === 'pages') {
            setShowCreatePageModal(true);
        } else {
            setCurrentItem(null);
            setIsEditing(true);
            setSearchParams(prev => {
                const next = new URLSearchParams(prev);
                if (!portal) next.set('tab', activeTab);
                next.set('edit', 'new');
                return next;
            });
        }
    };

    const handleCreatePageSubmit = async (newPageData) => {
        closeModals();
        try {
            const result = await savePage(newPageData);
            setPages(prev => [result.page, ...prev.filter(p => p.id !== result.page.id)]);
            if (result.isCloudSynced) {
                toast.success('Page created! Opening visual studio editor...');
            } else {
                toast.success('Page created & saved! Opening visual studio editor...');
            }
            setCurrentItem(result.page);
            setIsEditing(true);
            setSearchParams(prev => {
                const next = new URLSearchParams(prev);
                if (!portal) next.set('tab', 'pages');
                next.set('edit', 'true');
                if (result.page?.id) next.set('item', result.page.id);
                return next;
            });
        } catch (err) {
            console.error('Failed to create page:', err);
            toast.error(`Failed to create page: ${err.message || 'Unknown error'}`);
        }
    };

    const handleToggleNavPresence = async (pageId, currentVal) => {
        try {
            await updateDoc(doc(db, 'pages', pageId), {
                includeInNav: !currentVal,
                updatedAt: serverTimestamp()
            });
            setPages(prev => prev.map(p => p.id === pageId ? { ...p, includeInNav: !currentVal } : p));
            toast.success(`Navigation updated!`);
        } catch (err) {
            toast.error('Failed to update navigation.');
        }
    };

    const handleCloseEditor = () => {
        setIsEditing(false);
        setCurrentItem(null);
        if (searchParams.get('edit')) {
            navigate(-1);
        }
        if (activeTab === 'pages') fetchPages();
        else if (activeTab === 'blogs') fetchBlogs();
        else if (activeTab === 'jobs') fetchJobs();
    };

    const handleMigrate = async () => {
        if (!window.confirm("This will import legacy blogs and jobs into your database. Continue?")) return;
        setLoading(true);
        try {
            let blogsAdded = 0;
            for (const blog of blogsData) {
                await addDoc(collection(db, "blogs"), {
                    title: blog.title,
                    excerpt: blog.excerpt,
                    category: blog.category,
                    date: blog.date,
                    author: blog.author || 'Admin',
                    image: typeof blog.image === 'string' ? blog.image : '',
                    slug: generateSlug(blog.title),
                    createdAt: serverTimestamp()
                });
                blogsAdded++;
            }

            let jobsAdded = 0;
            for (const job of jobsData) {
                await addDoc(collection(db, "jobs"), {
                    title: job.title,
                    level: job.level || 'Mid Level',
                    experience: job.experience || '',
                    location: job.location || 'Remote',
                    type: job.type || 'Full-Time',
                    category: job.category || 'Finance',
                    description: job.description || '',
                    responsibilities: job.responsibilities || [],
                    requirements: job.requirements || [],
                    createdAt: serverTimestamp()
                });
                jobsAdded++;
            }

            toast.success(`Imported ${blogsAdded} blogs and ${jobsAdded} jobs!`);
            fetchBlogs();
            fetchJobs();
        } catch (error) {
            console.error("Migration failed:", error);
            toast.error("Migration failed.");
        } finally {
            setLoading(false);
        }
    };

    const handleCopyLink = (link, label) => {
        navigator.clipboard.writeText(link).then(() => {
            setCopiedLink(label);
            toast.success(`${label} link copied!`);
            setTimeout(() => setCopiedLink(''), 2000);
        });
    };

    // ── derived data ───────────────────────────────────────────────────────────
    const getActiveItems = () => {
        if (activeTab === 'pages') return pages;
        if (activeTab === 'blogs') return blogs;
        if (activeTab === 'jobs') return jobs;
        if (activeTab === 'case-studies') return caseStudies;
        return [];
    };

    const filteredItems = getActiveItems().filter(item =>
        item.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.category && item.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.slug && item.slug.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    // ── editor redirect ────────────────────────────────────────────────────────
    if (isEditing) {
        if (activeTab === 'pages') {
            return <PageBuilder existingPage={currentItem} onClose={handleCloseEditor} />;
        } else if (activeTab === 'blogs') {
            return <BlogEditor existingBlog={currentItem} onClose={handleCloseEditor} />;
        } else if (activeTab === 'jobs') {
            return <JobEditor existingJob={currentItem} onClose={handleCloseEditor} />;
        }
    }

    // ── access management portals ──────────────────────────────────────────────
    const portalLinks = [
        { label: 'CMS Page Builder Portal', path: '/admin/pages', desc: 'Custom website page creator & CMS', icon: <Layers size={18} /> },
        { label: 'Blog Writer Portal', path: '/admin/blogs', desc: 'Only blog management visible', icon: <FileText size={18} /> },
        { label: 'Job Recruiter Portal', path: '/admin/jobs', desc: 'Only job listings visible', icon: <Briefcase size={18} /> },
        { label: 'Case Studies Portal', path: '/admin/case-studies', desc: 'Only case studies visible', icon: <BookOpen size={18} /> },
        { label: 'Master Admin', path: '/admin/dashboard', desc: 'Full access to everything', icon: <Share2 size={18} /> },
    ];

    // ── tab config ─────────────────────────────────────────────────────────────
    const tabConfig = [
        { key: 'pages', label: 'Pages (CMS)', icon: <Layers size={18} /> },
        { key: 'blogs', label: 'Blogs', icon: <FileText size={18} /> },
        { key: 'jobs', label: 'Jobs', icon: <Briefcase size={18} /> },
        { key: 'case-studies', label: 'Case Studies', icon: <BookOpen size={18} /> },
    ];

    return (
        <div className="min-h-screen bg-bloom-dark text-slate-900 dark:text-white pt-32 pb-12 px-6 md:px-12 font-sans relative overflow-x-hidden transition-colors duration-300">
            {/* Background glow effects */}
            <div className="fixed top-0 left-0 w-[500px] h-[500px] bg-bloom-primary/10 rounded-full blur-[120px] pointer-events-none"></div>
            <div className="fixed bottom-0 right-0 w-[500px] h-[500px] bg-bloom-secondary/10 rounded-full blur-[120px] pointer-events-none"></div>

            <div className="max-w-7xl mx-auto relative z-10">
                <header className="flex flex-col md:flex-row justify-between items-end gap-6 mb-12 border-b border-slate-200 dark:border-white/5 pb-8">
                    <div>
                        {portal && (
                            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-bloom-primary/20 text-bloom-primary border border-bloom-primary/30 mb-4">
                                {portalConfig[portal]?.icon} Restricted Portal
                            </span>
                        )}
                        <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-slate-900 via-slate-700 to-slate-500 dark:from-white dark:via-gray-200 dark:to-gray-400 bg-clip-text text-transparent">
                            {dashTitle}
                        </h1>
                        <p className="text-slate-600 dark:text-bloom-text-muted text-lg">{dashSubtitle}</p>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                        <button
                            onClick={() => navigate('/')}
                            className="bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white px-5 py-3 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 hover:border-slate-300 dark:hover:border-white/20 transition-all duration-300 flex items-center gap-2 backdrop-blur-md text-sm font-semibold shadow-sm"
                            title="Return to website"
                        >
                            <ArrowLeft size={18} /> Back to Site
                        </button>
                        {!portal && (
                            <>
                                <button
                                    onClick={() => setShowAccessModal(true)}
                                    className="text-slate-600 dark:text-bloom-text-muted hover:text-slate-900 dark:hover:text-white px-4 py-2 text-sm font-medium transition-all flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-white/10"
                                    title="Share portal access links"
                                >
                                    <Link2 size={16} /> Access Management
                                </button>
                                <button
                                    onClick={() => setShowTeamModal(true)}
                                    className="text-slate-600 dark:text-bloom-text-muted hover:text-slate-900 dark:hover:text-white px-4 py-2 text-sm font-medium transition-all flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-white/10"
                                    title="Manage team members & assign role access"
                                >
                                    <Shield size={16} className="text-bloom-primary" /> Team Roles
                                </button>
                                <button
                                    onClick={handleMigrate}
                                    className="text-slate-600 dark:text-bloom-text-muted hover:text-slate-900 dark:hover:text-white px-4 py-2 text-sm font-medium transition-all flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-white/5 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-white/10"
                                    title="Import legacy static data"
                                >
                                    <RefreshCw size={16} /> Import Data
                                </button>
                            </>
                        )}
                        <button
                            onClick={handleLogout}
                            className="bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white px-6 py-3 rounded-full hover:bg-rose-50 dark:hover:bg-red-500/10 hover:border-rose-300 dark:hover:border-red-500/30 hover:text-rose-600 dark:hover:text-red-300 transition-all duration-300 flex items-center gap-2 backdrop-blur-md text-sm font-semibold shadow-sm"
                        >
                            <LogOut size={18} /> Logout
                        </button>
                    </div>
                </header>

                {/* ── WORKSPACE MODULES CARD ────────────────────────────────────── */}
                {activeTab === 'pages' && (
                    <div className="mb-10 animate-fadeIn">
                        <div className="flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400 mb-3 uppercase tracking-wider">
                            <Zap size={16} />
                            <span>Workspace Modules</span>
                        </div>
                        <div className="bg-white dark:bg-white/5 border border-slate-200/90 dark:border-white/10 rounded-3xl p-6 sm:p-8 backdrop-blur-xl relative overflow-hidden group hover:border-bloom-primary/40 transition-all shadow-xl dark:shadow-2xl">
                            <div className="flex flex-col gap-6">
                                {/* Top Info Row */}
                                <div className="flex items-start gap-5">
                                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-bloom-primary/10 border border-bloom-primary/25 text-bloom-primary flex items-center justify-center shrink-0 shadow-sm">
                                        <Layers size={30} />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                                            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2 group-hover:text-bloom-primary dark:group-hover:text-bloom-blue transition-colors">
                                                <span>CMS Visual Page Builder</span>
                                                <ExternalLink size={16} className="text-bloom-primary" />
                                            </h3>
                                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-bloom-primary/10 dark:bg-bloom-primary/20 text-bloom-primary border border-bloom-primary/25 dark:border-bloom-primary/30">
                                                {pages.length} Pages
                                            </span>
                                        </div>
                                        <p className="text-xs sm:text-sm text-slate-600 dark:text-gray-400 max-w-3xl leading-relaxed">
                                            Drag-and-drop visual studio with 20+ responsive blocks (Top Banner, Cards Grid, FAQs, Process Steps, Video, Testimonials) and live style controls.
                                        </p>
                                    </div>
                                </div>

                                {/* Bottom Action Buttons Row */}
                                <div className="flex flex-wrap items-center gap-3 pt-5 border-t border-slate-200/80 dark:border-white/10">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (pages.length > 0) handleEdit(pages[0]);
                                            else setShowCreatePageModal(true);
                                        }}
                                        className="px-5 py-2.5 rounded-full font-bold text-white bg-slate-900 dark:bg-slate-900 border border-slate-800 dark:border-white/10 hover:border-bloom-primary/50 hover:bg-slate-800 transition-all text-xs sm:text-sm flex items-center gap-2 shadow-md hover:scale-[1.02] active:scale-95"
                                    >
                                        <span>Open CMS Builder</span>
                                        <ArrowRight size={15} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowCreatePageModal(true)}
                                        className="px-5 py-2.5 rounded-full font-bold text-white bg-bloom-primary hover:bg-bloom-primary/90 transition-all text-xs sm:text-sm flex items-center gap-1.5 shadow-md shadow-bloom-primary/20 hover:scale-[1.02] active:scale-95"
                                    >
                                        <Plus size={16} />
                                        <span>New Page</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowNavManageModal(true)}
                                        className="px-4 py-2.5 rounded-full font-bold text-slate-700 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/5 hover:bg-slate-200/70 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 transition-all text-xs sm:text-sm flex items-center gap-1.5"
                                    >
                                        <Settings size={15} />
                                        <span>Navigation</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowEventModal(true)}
                                        className="px-4 py-2.5 rounded-full font-bold text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-white bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 border border-amber-300 dark:border-amber-500/30 transition-all text-xs sm:text-sm flex items-center gap-1.5 shadow-sm hover:scale-[1.02] active:scale-95"
                                        title="Manage Site-Wide Events, Offers, Holiday Banners & Popups"
                                    >
                                        <Sparkles size={15} className="text-amber-600 dark:text-amber-400" />
                                        <span>Events &amp; Popups</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowThemeModal(true)}
                                        className="px-4 py-2.5 rounded-full font-bold text-indigo-700 dark:text-indigo-300 hover:text-indigo-950 dark:hover:text-white bg-indigo-50 dark:bg-indigo-500/10 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 border border-indigo-300 dark:border-indigo-500/30 transition-all text-xs sm:text-sm flex items-center gap-1.5 shadow-sm hover:scale-[1.02] active:scale-95"
                                        title="Configure Default Light/Dark Theme Per Website Page"
                                    >
                                        <Palette size={15} className="text-indigo-600 dark:text-indigo-400" />
                                        <span>Page Themes</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowFaqModal(true)}
                                        className="px-4 py-2.5 rounded-full font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-500/30 transition-all text-xs sm:text-sm flex items-center gap-1.5 shadow-sm hover:scale-[1.02] active:scale-95"
                                        title="Add, Edit, or Reorder Contact Page FAQs"
                                    >
                                        <HelpCircle size={15} className="text-emerald-600 dark:text-emerald-400" />
                                        <span>Manage FAQs</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowCategoryModal(true)}
                                        className="px-4 py-2.5 rounded-full font-bold text-violet-700 dark:text-violet-300 hover:text-violet-950 dark:hover:text-white bg-violet-50 dark:bg-violet-500/10 hover:bg-violet-100 dark:hover:bg-violet-500/20 border border-violet-300 dark:border-violet-500/30 transition-all text-xs sm:text-sm flex items-center gap-1.5 shadow-sm hover:scale-[1.02] active:scale-95"
                                        title="Add, Rename, or Remove Categories for Blogs & Case Studies"
                                    >
                                        <Tags size={15} className="text-violet-600 dark:text-violet-400" />
                                        <span>Categories</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tabs & Actions Bar */}
                <div className="space-y-6 mb-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-4 bg-white dark:bg-white/5 rounded-2xl border border-slate-200/90 dark:border-white/10 backdrop-blur-md shadow-xl">
                        {!portal ? (
                            <div className="flex flex-wrap p-1 bg-slate-100 dark:bg-black/40 rounded-xl self-start md:self-auto gap-1">
                                {tabConfig.map(tab => (
                                    <button
                                        key={tab.key}
                                        onClick={() => handleTabChange(tab.key)}
                                        className={`px-5 py-2.5 rounded-lg font-bold transition-all flex items-center gap-2 text-sm ${activeTab === tab.key ? 'bg-bloom-primary text-white shadow-lg shadow-bloom-primary/20' : 'text-slate-600 dark:text-gray-400 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-white/5'}`}
                                    >
                                        {tab.icon} {tab.label}
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <div className="flex p-1 bg-slate-100 dark:bg-black/40 rounded-xl self-start md:self-auto">
                                <div className="px-6 py-3 rounded-lg font-bold bg-bloom-primary text-white shadow-lg shadow-bloom-primary/20 flex items-center gap-2">
                                    {tabConfig.find(t => t.key === portal)?.icon}
                                    {tabConfig.find(t => t.key === portal)?.label}
                                </div>
                            </div>
                        )}

                        <div className="flex flex-col sm:flex-row flex-1 max-w-xl gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500" size={20} />
                                <input
                                    type="text"
                                    placeholder={`Search ${activeTab === 'pages' ? 'custom pages' : activeTab}...`}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full bg-slate-50 dark:bg-bloom-dark/50 border border-slate-200 dark:border-white/10 rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:border-bloom-primary/50 focus:ring-1 focus:ring-bloom-primary/50 transition-colors text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-gray-500"
                                />
                            </div>
                            {activeTab !== 'case-studies' && (
                                <button
                                    onClick={handleCreate}
                                    className="bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-bold px-6 py-3 rounded-xl hover:shadow-lg hover:shadow-bloom-primary/25 hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2 whitespace-nowrap"
                                >
                                    <Plus size={20} /> {activeTab === 'pages' ? 'Create New Page' : 'Add New'}
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Content List */}
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-32 opacity-50">
                        <div className="w-12 h-12 border-4 border-bloom-primary border-t-transparent rounded-full animate-spin mb-4"></div>
                        <p className="text-slate-600 dark:text-bloom-text-muted">Loading content...</p>
                    </div>
                ) : filteredItems.length > 0 ? (
                    <div className="bg-white dark:bg-white/5 border border-slate-200/90 dark:border-white/10 rounded-3xl overflow-hidden backdrop-blur-xl shadow-xl dark:shadow-2xl">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 dark:bg-white/5 text-slate-500 dark:text-gray-400 text-xs uppercase tracking-wider font-semibold border-b border-slate-200 dark:border-white/5">
                                        <th className="p-6">Content Details</th>
                                        <th className="p-6">{activeTab === 'pages' ? 'Status & Nav' : activeTab === 'case-studies' ? 'Category' : 'Category / Level'}</th>
                                        <th className="p-6">{activeTab === 'pages' ? 'URL Slug' : activeTab === 'case-studies' ? 'Location' : 'Last Updated'}</th>
                                        <th className="p-6 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                                    {filteredItems.map((item, index) => (
                                        <tr key={item.id} className="group hover:bg-slate-50/80 dark:hover:bg-white/[0.04] transition-colors relative">
                                            <td className="p-6">
                                                <div className="flex items-center gap-5">
                                                    {activeTab === 'pages' && (
                                                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-bloom-primary/20 to-purple-500/20 flex items-center justify-center text-bloom-primary shrink-0 border border-bloom-primary/30">
                                                            <Layers size={22} />
                                                        </div>
                                                    )}
                                                    {activeTab === 'blogs' && (
                                                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-bloom-dark/50 shrink-0 border border-white/10">
                                                            {item.image ? (
                                                                <img
                                                                    src={resolveBlogImage(item.image)}
                                                                    alt={item.title}
                                                                    onError={(e) => {
                                                                        e.currentTarget.onerror = null;
                                                                        e.currentTarget.src = defaultCover;
                                                                    }}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <img
                                                                    src={defaultCover}
                                                                    alt={item.title}
                                                                    className="w-full h-full object-cover opacity-60"
                                                                />
                                                            )}
                                                        </div>
                                                    )}
                                                    {activeTab === 'jobs' && (
                                                        <div className="w-12 h-12 rounded-xl bg-bloom-primary/10 flex items-center justify-center text-bloom-primary shrink-0 border border-bloom-primary/20">
                                                            <Briefcase size={20} />
                                                        </div>
                                                    )}
                                                    {activeTab === 'case-studies' && (
                                                        <div className="w-16 h-16 rounded-xl overflow-hidden bg-bloom-dark/50 shrink-0 border border-white/10">
                                                            {item.image ? (
                                                                <img
                                                                    src={resolveBlogImage(item.image)}
                                                                    alt={item.title}
                                                                    onError={(e) => {
                                                                        e.currentTarget.onerror = null;
                                                                        e.currentTarget.src = defaultCover;
                                                                    }}
                                                                    className="w-full h-full object-cover"
                                                                />
                                                            ) : (
                                                                <img
                                                                    src={defaultCover}
                                                                    alt={item.title}
                                                                    className="w-full h-full object-cover opacity-60"
                                                                />
                                                            )}
                                                        </div>
                                                    )}
                                                    <div>
                                                        <div className="flex items-center gap-2 mb-1">
                                                            <h3 className="font-bold text-slate-900 dark:text-white text-lg line-clamp-1 group-hover:text-bloom-blue transition-colors">
                                                                {item.title}
                                                            </h3>
                                                            {item.isDynamic === false && (
                                                                <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-500 border border-amber-500/20 font-bold uppercase tracking-wider">
                                                                    {activeTab === 'case-studies' ? 'Static' : 'Example'}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-gray-500 text-sm line-clamp-1">
                                                            {activeTab === 'pages'
                                                                ? `${item.blocks?.length || 0} sections • ${item.category || 'General'}`
                                                                : activeTab === 'blogs'
                                                                    ? item.excerpt
                                                                    : activeTab === 'jobs'
                                                                        ? `${item.location} • ${item.type}`
                                                                        : item.challenge || item.atGlance || ''}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-6">
                                                {activeTab === 'pages' ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${
                                                            item.status === 'published'
                                                                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                                        }`}>
                                                            {item.status || 'published'}
                                                        </span>
                                                        {item.includeInNav && (
                                                            <span className="text-[10px] px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded-full font-bold">
                                                                In Nav
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${
                                                        activeTab === 'blogs' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20'
                                                        : activeTab === 'jobs' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                                    }`}>
                                                        {activeTab === 'blogs' ? item.category
                                                            : activeTab === 'jobs' ? item.level
                                                            : item.category}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-6 text-sm text-slate-500 dark:text-gray-500 font-mono">
                                                {activeTab === 'pages' ? (
                                                    <code className="text-xs text-bloom-primary dark:text-bloom-blue bg-slate-100 dark:bg-white/5 px-2 py-1 rounded">
                                                        {getPageUrl(item)}
                                                    </code>
                                                ) : activeTab === 'case-studies' ? (
                                                    item.location || 'N/A'
                                                ) : (
                                                    item.updatedAt?.seconds ? new Date(item.updatedAt.seconds * 1000).toLocaleDateString() : (item.date || 'N/A')
                                                )}
                                            </td>
                                            <td className="p-6">
                                                <div className="flex justify-end items-center gap-3 opacity-60 group-hover:opacity-100 transition-opacity">
                                                    {activeTab === 'pages' && (
                                                        <>
                                                            <button
                                                                onClick={() => window.open(getPageUrl(item), '_blank')}
                                                                className="p-2.5 text-blue-400 hover:bg-blue-400/10 rounded-xl transition-all hover:scale-110"
                                                                title="View Live Page"
                                                            >
                                                                <Eye size={18} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleCopyLink(`${window.location.origin}${getPageUrl(item)}`, item.title)}
                                                                className="p-2.5 text-slate-500 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl transition-all hover:scale-110"
                                                                title="Copy URL"
                                                            >
                                                                <Copy size={18} />
                                                            </button>
                                                        </>
                                                    )}
                                                    {activeTab === 'blogs' && (
                                                        <button
                                                            onClick={() => navigate(`/blogs/${item.slug || generateSlug(item.title) || item.id}`)}
                                                            className="p-2.5 text-blue-400 hover:bg-blue-400/10 rounded-xl transition-all hover:scale-110"
                                                            title="View Live"
                                                        >
                                                            <Eye size={18} />
                                                        </button>
                                                    )}
                                                    {activeTab === 'case-studies' && (
                                                        <button
                                                            onClick={() => navigate(`/case-studies/${item.id}`)}
                                                            className="p-2.5 text-blue-400 hover:bg-blue-400/10 rounded-xl transition-all hover:scale-110"
                                                            title="View Live"
                                                        >
                                                            <Eye size={18} />
                                                        </button>
                                                    )}
                                                    {activeTab !== 'case-studies' && (
                                                        <>
                                                            <button
                                                                onClick={() => handleEdit(item)}
                                                                className="p-2.5 text-emerald-400 hover:bg-emerald-400/10 rounded-xl transition-all hover:scale-110"
                                                                title="Edit"
                                                            >
                                                                <Edit2 size={18} />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(item, activeTab)}
                                                                className="p-2.5 text-red-400 hover:bg-red-400/10 rounded-xl transition-all hover:scale-110"
                                                                title="Delete"
                                                            >
                                                                <Trash2 size={18} />
                                                            </button>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-32 bg-white/5 rounded-3xl border border-white/5 border-dashed">
                        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6 text-gray-600">
                            {activeTab === 'pages' ? <Layers size={32} /> : activeTab === 'blogs' ? <FileText size={32} /> : activeTab === 'jobs' ? <Briefcase size={32} /> : <BookOpen size={32} />}
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">No {activeTab === 'pages' ? 'pages' : activeTab === 'case-studies' ? 'case studies' : activeTab} found</h3>
                        <p className="text-gray-500 mb-8 max-w-sm text-center">
                            {activeTab === 'pages'
                                ? 'Create your first custom landing or service page with the visual studio block builder.'
                                : activeTab === 'case-studies'
                                    ? 'Case studies are managed from the codebase.'
                                    : `It looks like you haven't added any ${activeTab === 'blogs' ? 'blog posts' : 'jobs'} yet. Get started by creating one.`}
                        </p>
                        {activeTab !== 'case-studies' && (
                            <button
                                onClick={handleCreate}
                                className="bg-bloom-primary text-bloom-dark font-bold px-8 py-3 rounded-full hover:bg-white transition-all shadow-lg shadow-bloom-primary/20"
                            >
                                Create {activeTab === 'pages' ? 'Custom Page' : activeTab === 'blogs' ? 'Blog Post' : 'Job'}
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* ── CREATE NEW PAGE WIZARD MODAL ──────────────────────────────────── */}
            <CreatePageModal
                isOpen={showCreatePageModal}
                onClose={() => closeModals()}
                onCreate={handleCreatePageSubmit}
            />

            {/* ── NAVIGATION MANAGER MODAL ──────────────────────────────────────── */}
            {showNavManageModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fadeIn"
                    onClick={() => closeModals()}
                >
                    <div
                        className="relative w-full max-w-lg bg-bloom-dark border border-white/10 rounded-3xl overflow-hidden shadow-2xl p-6 sm:p-8"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
                            <div>
                                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                                    <Settings className="text-bloom-primary" size={20} />
                                    Navbar Navigation Manager
                                </h3>
                                <p className="text-xs text-gray-400 mt-0.5">Toggle which CMS pages show up in the Services dropdown</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => closeModals()}
                                className="p-1.5 text-gray-400 hover:text-white rounded-lg"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="space-y-3 max-h-96 overflow-y-auto">
                            {pages.map((p) => (
                                <div
                                    key={p.id}
                                    className="p-3.5 bg-white/5 border border-white/10 rounded-2xl flex items-center justify-between"
                                >
                                    <div>
                                        <h4 className="text-sm font-bold text-white">{p.title}</h4>
                                        <span className="text-xs text-gray-400 font-mono">/p/{p.slug}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleToggleNavPresence(p.id, p.includeInNav)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                                            p.includeInNav
                                                ? 'bg-bloom-primary text-white'
                                                : 'bg-white/5 text-gray-400 hover:text-white'
                                        }`}
                                    >
                                        {p.includeInNav ? '✓ In Navbar' : '+ Add to Nav'}
                                    </button>
                                </div>
                            ))}
                        </div>

                        <div className="pt-4 mt-6 border-t border-white/10 flex justify-end">
                            <button
                                type="button"
                                onClick={() => closeModals()}
                                className="px-6 py-2.5 bg-bloom-primary text-white font-bold rounded-xl text-xs"
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Access Management Modal ───────────────────────────────────────── */}
            {showAccessModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn"
                    onClick={() => closeModals()}
                >
                    <div
                        className="relative w-full max-w-lg bg-bloom-dark border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-8">
                            <div className="flex items-center justify-between mb-6">
                                <div>
                                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                                        <Link2 className="text-bloom-primary" size={24} />
                                        Access Management
                                    </h2>
                                    <p className="text-gray-400 text-sm mt-1">Share these links with your team members</p>
                                </div>
                                <button
                                    onClick={() => closeModals()}
                                    className="p-2 hover:bg-white/10 rounded-xl transition-colors text-gray-400 hover:text-white"
                                >
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="space-y-3">
                                {portalLinks.map((portal) => {
                                    const fullLink = `${window.location.origin}${portal.path}`;
                                    const isCopied = copiedLink === portal.label;
                                    return (
                                        <div
                                            key={portal.path}
                                            className="flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/[0.08] transition-colors group"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-xl bg-bloom-primary/10 flex items-center justify-center text-bloom-primary">
                                                    {portal.icon}
                                                </div>
                                                <div>
                                                    <h4 className="text-white font-semibold text-sm">{portal.label}</h4>
                                                    <p className="text-gray-500 text-xs">{portal.desc}</p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleCopyLink(fullLink, portal.label)}
                                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                                                    isCopied
                                                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                                        : 'bg-white/5 text-gray-300 border border-white/10 hover:bg-bloom-primary/10 hover:text-bloom-primary hover:border-bloom-primary/30'
                                                }`}
                                            >
                                                {isCopied ? <Check size={14} /> : <Copy size={14} />}
                                                {isCopied ? 'Copied!' : 'Copy'}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="mt-6 p-4 bg-bloom-primary/5 border border-bloom-primary/20 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                <div>
                                    <p className="text-gray-300 font-semibold text-xs mb-0.5">Need individual user accounts & custom roles?</p>
                                    <p className="text-gray-400 text-[11px] leading-relaxed">
                                        Grant individual team members access with their own email.
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        setShowAccessModal(false);
                                        setShowTeamModal(true);
                                    }}
                                    className="px-4 py-2 bg-bloom-primary text-white text-xs font-bold rounded-xl hover:shadow-lg hover:shadow-bloom-primary/25 transition-all shrink-0"
                                >
                                    Manage Team Members &rarr;
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            {/* ── SITE-WIDE EVENTS, OFFERS & POPUPS MODAL ───────────────────────── */}
            <EventManagerModal
                isOpen={showEventModal}
                onClose={() => closeModals()}
            />
            <PageThemeManagerModal
                isOpen={showThemeModal}
                onClose={() => closeModals()}
            />
            <FaqManagerModal
                isOpen={showFaqModal}
                onClose={() => closeModals()}
            />
            <CategoryManagerModal
                isOpen={showCategoryModal}
                onClose={() => closeModals()}
            />
            <TeamManagementModal
                isOpen={showTeamModal}
                onClose={() => closeModals()}
            />
        </div>
    );
};

export default Dashboard;
