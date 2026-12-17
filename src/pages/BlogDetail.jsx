import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
    doc, getDoc, collection, query, where, getDocs,
    updateDoc, increment, addDoc, serverTimestamp, orderBy,
    limit, deleteDoc
} from 'firebase/firestore';
import { db } from '../firebase';
import {
    ArrowLeft, Calendar, User, Heart, MessageCircle,
    Share2, Send, X, Link2, Check, Linkedin, Twitter, Facebook,
    Trash2, Edit2, Clock, BookOpen, ChevronRight,
    Sparkles, ArrowRight, ArrowUpRight, CheckCircle2, Bookmark,
    Printer, ListChecks
} from 'lucide-react';
import { generateSlug } from '../utils/slug';
import Reveal from '../components/common/Reveal';
import BlogRenderer from '../components/blog/BlogRenderer';
import { blogsData } from '../data/blogs';
import defaultCover from '../assets/cover.webp';
import SEO from '../components/SEO';

const resolveBlogImage = (img) => {
    if (!img || typeof img !== 'string') return defaultCover;
    const trimmed = img.trim();
    if (!trimmed || trimmed === 'undefined' || trimmed === 'null' || trimmed.includes('/src/assets/cover')) {
        return defaultCover;
    }
    return trimmed;
};

// ── helpers ────────────────────────────────────────────────────────────────────

const timeAgo = (timestamp) => {
    if (!timestamp) return '';
    const date = timestamp?.seconds
        ? new Date(timestamp.seconds * 1000)
        : new Date(timestamp);
    const diff = Math.floor((Date.now() - date.getTime()) / 1000);
    if (diff < 60)    return `${diff}s ago`;
    if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
};

const getReadingTime = (content) => {
    if (!content) return '4 min read';
    const textOnly = content.replace(/<[^>]+>/g, ' ');
    const words = textOnly.trim().split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 220));
    return `${minutes} min read`;
};

const extractHeadings = (html) => {
    if (!html) return [];
    const headings = [];
    const regex = /<h([23])[^>]*>(.*?)<\/h\1>/gi;
    let match;
    while ((match = regex.exec(html)) !== null) {
        const level = parseInt(match[1], 10);
        const text = match[2].replace(/<[^>]+>/g, '').trim();
        const id = generateSlug(text);
        if (text) {
            headings.push({ level, text, id });
        }
    }
    return headings;
};

const LIKED_KEY       = (id) => `blog_liked_${id}`;
const LIKE_DOC_KEY    = (id) => `blog_like_doc_${id}`;
const COMMENT_IDS_KEY = (id) => `blog_comment_ids_${id}`;

const getMyCommentIds = (blogId) => {
    try { return JSON.parse(localStorage.getItem(COMMENT_IDS_KEY(blogId)) || '[]'); }
    catch { return []; }
};
const addMyCommentId = (blogId, commentId) => {
    const ids = getMyCommentIds(blogId);
    localStorage.setItem(COMMENT_IDS_KEY(blogId), JSON.stringify([...ids, commentId]));
};
const removeMyCommentId = (blogId, commentId) => {
    const ids = getMyCommentIds(blogId).filter(id => id !== commentId);
    localStorage.setItem(COMMENT_IDS_KEY(blogId), JSON.stringify(ids));
};

const avatarColor = (name = '') => {
    const colors = [
        'from-violet-500 to-purple-600',
        'from-blue-500 to-cyan-500',
        'from-emerald-400 to-teal-500',
        'from-rose-400 to-pink-500',
        'from-amber-400 to-orange-500',
        'from-bloom-primary to-bloom-blue',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
    return colors[hash % colors.length];
};

// ── component ──────────────────────────────────────────────────────────────────

const BlogDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const commentSectionRef = useRef(null);
    const likePopoverRef    = useRef(null);

    const [blog, setBlog]       = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError]     = useState('');

    // Reading & Scroll Tracking
    const [readProgress, setReadProgress]     = useState(0);
    const [activeHeadingId, setActiveHeadingId] = useState('');

    // Likes
    const [likes, setLikes]             = useState(0);
    const [hasLiked, setHasLiked]       = useState(false);
    const [myLikeDocId, setMyLikeDocId] = useState(null);
    const [likeAnimate, setLikeAnimate] = useState(false);
    const [likersList, setLikersList]   = useState([]);
    const [showLikePopover, setShowLikePopover] = useState(false);
    const [likeName, setLikeName]       = useState('');
    const [isLiking, setIsLiking]       = useState(false);

    // Comments
    const [comments, setComments]           = useState([]);
    const [commentsCount, setCommentsCount] = useState(0);
    const [commentName, setCommentName]     = useState('');
    const [commentText, setCommentText]     = useState('');
    const [isCommenting, setIsCommenting]   = useState(false);
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [editingCommentText, setEditingCommentText] = useState('');
    const [myCommentIds, setMyCommentIds]   = useState([]);

    // Share & Bookmark
    const [showShareMenu, setShowShareMenu] = useState(false);
    const [copied, setCopied]               = useState(false);
    const [isBookmarked, setIsBookmarked]   = useState(false);

    // ── scroll progress tracker ────────────────────────────────────────────────
    useEffect(() => {
        const handleScroll = () => {
            const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
            if (totalHeight > 0) {
                const progress = Math.min(100, Math.max(0, (window.scrollY / totalHeight) * 100));
                setReadProgress(progress);
            }

            // Heading spy
            const headings = document.querySelectorAll('.blog-content h2, .blog-content h3');
            let currentId = '';
            headings.forEach((heading) => {
                const rect = heading.getBoundingClientRect();
                if (rect.top <= 160) {
                    currentId = heading.id;
                }
            });
            if (currentId) {
                setActiveHeadingId(currentId);
            }
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    // ── fetch blog ─────────────────────────────────────────────────────────────
    useEffect(() => {
        const fetchBlog = async () => {
            setLoading(true);
            try {
                try {
                    const docRef = doc(db, 'blogs', id);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        const data = { id: docSnap.id, ...docSnap.data() };
                        setBlog(data);
                        setLikes(data.likesCount || 0);
                        setCommentsCount(data.commentsCount || 0);
                        setLoading(false);
                        return;
                    }
                } catch (_) {}

                const q = query(collection(db, 'blogs'), where('slug', '==', id));
                const snap = await getDocs(q);
                if (!snap.empty) {
                    const blogDoc = snap.docs[0];
                    const data = { id: blogDoc.id, ...blogDoc.data() };
                    setBlog(data);
                    setLikes(data.likesCount || 0);
                    setCommentsCount(data.commentsCount || 0);
                    setLoading(false);
                    return;
                }

                const allDocs = await getDocs(collection(db, 'blogs'));
                const match = allDocs.docs.find(d => {
                    const data = d.data();
                    return data.title ? generateSlug(data.title) === id : false;
                });
                if (match) {
                    const data = { id: match.id, ...match.data() };
                    setBlog(data);
                    setLikes(data.likesCount || 0);
                    setCommentsCount(data.commentsCount || 0);
                    setLoading(false);
                    return;
                }

                const staticBlog = blogsData.find(b =>
                    b.id.toString() === id || (b.title && generateSlug(b.title) === id)
                );
                if (staticBlog) {
                    setBlog(staticBlog);
                    setLikes(staticBlog.likesCount || 0);
                    setCommentsCount(staticBlog.commentsCount || 0);
                } else {
                    setError('Blog not found');
                }
            } catch (err) {
                console.error('Error fetching blog:', err);
                setError('Failed to load blog post');
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchBlog();
    }, [id]);

    // ── SEO redirect ──────────────────────────────────────────────────────────
    useEffect(() => {
        if (!blog || loading) return;
        const canonicalSlug = blog.slug || generateSlug(blog.title);
        if (id && id !== canonicalSlug && id === blog.id)
            navigate(`/blogs/${canonicalSlug}`, { replace: true });
    }, [blog, id, loading, navigate]);

    // ── localStorage hydration ─────────────────────────────────────────────────
    useEffect(() => {
        if (blog?.id) {
            setHasLiked(localStorage.getItem(LIKED_KEY(blog.id)) === 'true');
            setMyLikeDocId(localStorage.getItem(LIKE_DOC_KEY(blog.id)));
            setMyCommentIds(getMyCommentIds(blog.id));
            setIsBookmarked(localStorage.getItem(`blog_bookmarked_${blog.id}`) === 'true');
        }
    }, [blog?.id]);

    // ── fetch likers ──────────────────────────────────────────────────────────
    useEffect(() => {
        const fetchLikers = async () => {
            if (!blog?.id) return;
            try {
                const q = query(
                    collection(db, 'blogs', blog.id, 'likes'),
                    orderBy('createdAt', 'desc'), limit(20)
                );
                const snap = await getDocs(q);
                setLikersList(snap.docs.map(d => ({ id: d.id, ...d.data() })));
            } catch (err) { console.warn('Could not fetch likers:', err.message); }
        };
        fetchLikers();
    }, [blog?.id]);

    // ── fetch comments ────────────────────────────────────────────────────────
    useEffect(() => {
        const fetchComments = async () => {
            if (!blog?.id) return;
            try {
                const q = query(
                    collection(db, 'blogs', blog.id, 'comments'),
                    orderBy('createdAt', 'desc')
                );
                const snap = await getDocs(q);
                setComments(snap.docs.map(d => ({ id: d.id, ...d.data() })));
            } catch (err) { console.warn('Could not fetch comments:', err.message); }
        };
        fetchComments();
    }, [blog?.id]);

    // ── close popovers on outside click ───────────────────────────────────────
    useEffect(() => {
        if (!showLikePopover) return;
        const handler = (e) => {
            if (likePopoverRef.current && !likePopoverRef.current.contains(e.target))
                setShowLikePopover(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [showLikePopover]);

    // ── table of contents extracted headings ──────────────────────────────────
    const headings = useMemo(() => {
        return extractHeadings(blog?.content);
    }, [blog?.content]);

    // ── related articles & prev/next navigation ───────────────────────────────
    const relatedPosts = useMemo(() => {
        if (!blog) return [];
        return blogsData
            .filter(b => b.id.toString() !== blog.id.toString() && generateSlug(b.title) !== id)
            .slice(0, 3);
    }, [blog, id]);

    const { prevPost, nextPost } = useMemo(() => {
        if (!blog || blogsData.length === 0) return { prevPost: null, nextPost: null };
        const currentIndex = blogsData.findIndex(
            b => b.id.toString() === blog.id.toString() || (b.title && generateSlug(b.title) === (blog.slug || id))
        );
        if (currentIndex === -1) {
            return {
                prevPost: blogsData[0] || null,
                nextPost: blogsData[1] || null,
            };
        }
        return {
            prevPost: currentIndex > 0 ? blogsData[currentIndex - 1] : null,
            nextPost: currentIndex < blogsData.length - 1 ? blogsData[currentIndex + 1] : null,
        };
    }, [blog, id]);

    // ── like handlers ─────────────────────────────────────────────────────────
    const handleLikeClick = () => {
        if (hasLiked) return;
        setShowLikePopover(true);
    };

    const handleLikeConfirm = async () => {
        if (hasLiked || !blog?.id) return;
        setIsLiking(true);
        const name = likeName.trim() || 'Anonymous';

        setLikes(prev => prev + 1);
        setHasLiked(true);
        setShowLikePopover(false);
        setLikeAnimate(true);
        setTimeout(() => setLikeAnimate(false), 600);
        localStorage.setItem(LIKED_KEY(blog.id), 'true');
        const optimisticLiker = { id: 'temp-like', name, createdAt: { seconds: Math.floor(Date.now() / 1000) } };
        setLikersList(prev => [optimisticLiker, ...prev]);

        try {
            const likeRef = await addDoc(collection(db, 'blogs', blog.id, 'likes'), {
                name, createdAt: serverTimestamp()
            });
            localStorage.setItem(LIKE_DOC_KEY(blog.id), likeRef.id);
            setMyLikeDocId(likeRef.id);
            await updateDoc(doc(db, 'blogs', blog.id), { likesCount: increment(1) });
            setLikersList(prev => prev.map(l => l.id === 'temp-like' ? { ...l, id: likeRef.id } : l));
        } catch (err) {
            console.error('Like failed:', err);
            setLikes(prev => prev - 1);
            setHasLiked(false);
            setMyLikeDocId(null);
            setLikersList(prev => prev.filter(l => l.id !== 'temp-like'));
            localStorage.removeItem(LIKED_KEY(blog.id));
            localStorage.removeItem(LIKE_DOC_KEY(blog.id));
        } finally {
            setIsLiking(false);
            setLikeName('');
        }
    };

    const handleUnlike = async () => {
        if (!hasLiked || !blog?.id || !myLikeDocId) return;

        setLikes(prev => Math.max(0, prev - 1));
        setHasLiked(false);
        setLikersList(prev => prev.filter(l => l.id !== myLikeDocId));
        const prevDocId = myLikeDocId;
        setMyLikeDocId(null);
        localStorage.removeItem(LIKED_KEY(blog.id));
        localStorage.removeItem(LIKE_DOC_KEY(blog.id));

        try {
            await deleteDoc(doc(db, 'blogs', blog.id, 'likes', prevDocId));
            await updateDoc(doc(db, 'blogs', blog.id), { likesCount: increment(-1) });
        } catch (err) {
            console.error('Unlike failed:', err);
            setLikes(prev => prev + 1);
            setHasLiked(true);
            setMyLikeDocId(prevDocId);
            localStorage.setItem(LIKED_KEY(blog.id), 'true');
            localStorage.setItem(LIKE_DOC_KEY(blog.id), prevDocId);
        }
    };

    // ── comment handlers ──────────────────────────────────────────────────────
    const handleCommentSubmit = async (e) => {
        e.preventDefault();
        if (!commentText.trim() || !blog?.id) return;
        setIsCommenting(true);

        const name = commentName.trim() || 'Anonymous';
        const tempId = 'temp-' + Date.now();
        const optimistic = {
            id: tempId, name,
            text: commentText.trim(),
            createdAt: { seconds: Math.floor(Date.now() / 1000) }
        };

        setComments(prev => [optimistic, ...prev]);
        setCommentsCount(prev => prev + 1);
        setCommentText('');
        setCommentName('');

        try {
            const ref = await addDoc(collection(db, 'blogs', blog.id, 'comments'), {
                name, text: optimistic.text, createdAt: serverTimestamp()
            });
            await updateDoc(doc(db, 'blogs', blog.id), { commentsCount: increment(1) });
            setComments(prev => prev.map(c => c.id === tempId ? { ...c, id: ref.id } : c));
            addMyCommentId(blog.id, ref.id);
            setMyCommentIds(getMyCommentIds(blog.id));
        } catch (err) {
            console.error('Comment failed:', err);
        } finally { setIsCommenting(false); }
    };

    const handleStartEditComment = (comment) => {
        setEditingCommentId(comment.id);
        setEditingCommentText(comment.text);
    };

    const handleSaveEditComment = async (commentId) => {
        if (!editingCommentText.trim() || !blog?.id) return;
        const newText = editingCommentText.trim();

        setComments(prev => prev.map(c => c.id === commentId ? { ...c, text: newText } : c));
        setEditingCommentId(null);
        setEditingCommentText('');

        try {
            await updateDoc(doc(db, 'blogs', blog.id, 'comments', commentId), {
                text: newText, updatedAt: serverTimestamp()
            });
        } catch (err) {
            console.error('Edit comment failed:', err);
        }
    };

    const handleDeleteComment = async (commentId) => {
        if (!window.confirm('Delete this comment?') || !blog?.id) return;

        setComments(prev => prev.filter(c => c.id !== commentId));
        setCommentsCount(prev => Math.max(0, prev - 1));
        removeMyCommentId(blog.id, commentId);
        setMyCommentIds(prev => prev.filter(id => id !== commentId));

        try {
            await deleteDoc(doc(db, 'blogs', blog.id, 'comments', commentId));
            await updateDoc(doc(db, 'blogs', blog.id), { commentsCount: increment(-1) });
        } catch (err) {
            console.error('Delete comment failed:', err);
        }
    };

    // ── share & bookmark handlers ─────────────────────────────────────────────
    const handleShare = (platform) => {
        const url = window.location.href;
        const text = `Read "${blog?.title}" on Offshore Minds:`;
        const urls = {
            linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
            twitter:  `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
            facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
        };
        if (platform === 'copy') {
            navigator.clipboard.writeText(url).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            });
        } else {
            window.open(urls[platform], '_blank', 'noopener,noreferrer');
        }
        setShowShareMenu(false);
    };

    const toggleBookmark = () => {
        if (!blog?.id) return;
        const next = !isBookmarked;
        setIsBookmarked(next);
        localStorage.setItem(`blog_bookmarked_${blog.id}`, next ? 'true' : 'false');
    };

    const scrollToComments = () => {
        commentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const scrollToHeading = (headingId) => {
        const target = document.getElementById(headingId);
        if (target) {
            const yOffset = -100;
            const y = target.getBoundingClientRect().top + window.pageYOffset + yOffset;
            window.scrollTo({ top: y, behavior: 'smooth' });
        }
    };

    // ── likers summary ────────────────────────────────────────────────────────
    const formatLikersSummary = () => {
        if (likersList.length === 0) return null;
        const names = likersList.slice(0, 3).map(l => l.name || 'Anonymous');
        const rest  = likersList.length - 3;
        if (likersList.length === 1) return `${names[0]} liked this`;
        if (likersList.length === 2) return `${names[0]} and ${names[1]} liked this`;
        if (rest <= 0)               return `${names[0]}, ${names[1]}, and ${names[2]} liked this`;
        return `${names[0]}, ${names[1]}, and ${rest + 1} others liked this`;
    };

    // ── loading / error ───────────────────────────────────────────────────────
    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-bloom-dark flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-bloom-primary/20 border-t-bloom-primary rounded-full animate-spin"></div>
            </div>
        );
    }

    if (error || !blog) {
        return (
            <div className="min-h-screen bg-slate-50 dark:bg-bloom-dark flex flex-col items-center justify-center text-slate-900 dark:text-white px-4">
                <div className="w-16 h-16 rounded-2xl bg-bloom-primary/10 flex items-center justify-center text-bloom-primary mb-6">
                    <BookOpen size={32} />
                </div>
                <h2 className="text-3xl font-extrabold mb-3">Article Not Found</h2>
                <p className="text-slate-600 dark:text-bloom-text-muted mb-8 max-w-md text-center">{error || 'The insight or article you are searching for is no longer available or has moved.'}</p>
                <Link to="/blogs" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue text-bloom-dark font-bold hover:shadow-lg transition-all">
                    <ArrowLeft size={18} /> Return to All Insights
                </Link>
            </div>
        );
    }

    const likersSummary = formatLikersSummary();
    const readTime = getReadingTime(blog.content);
    const h2Headings = headings.filter((h) => h.level === 2);
    const keyTakeaways = Array.isArray(blog.keyTakeaways) && blog.keyTakeaways.length > 0
        ? blog.keyTakeaways.map((text, idx) => ({ text, id: h2Headings[idx]?.id || null }))
        : h2Headings.slice(0, 4).map((h) => ({ text: h.text, id: h.id }));

    return (
        <div className="bg-white dark:bg-bloom-dark min-h-screen text-slate-900 dark:text-white pb-24 transition-colors duration-300">
            {/* Top Reading Progress Bar */}
            <div className="fixed top-0 left-0 w-full h-1 bg-slate-200/70 dark:bg-white/10 z-50">
                <div
                    className="h-full bg-gradient-to-r from-bloom-primary via-bloom-blue to-violet-500 transition-all duration-150 ease-out"
                    style={{ width: `${readProgress}%` }}
                />
            </div>

            {/* SEO Optimization */}
            <SEO
                title={blog.title}
                description={blog.excerpt || 'In-depth commercial real estate and institutional investment insights by Offshore Minds.'}
                path={`/blogs/${blog.slug || blog.id}`}
                image={blog.image || 'https://offshoreminds.com/favicon.jpeg'}
                type="article"
                keywords={blog.keywords ? blog.keywords.join(', ') : 'real estate, financial analysis, CRE, institutional underwriting'}
                schema={{
                    "@context": "https://schema.org",
                    "@type": "BlogPosting",
                    "mainEntityOfPage": {
                        "@type": "WebPage",
                        "@id": `https://offshoreminds.com/blogs/${blog.slug || blog.id}`
                    },
                    "headline": blog.title,
                    "description": blog.excerpt,
                    "image": blog.image ? [blog.image] : [],
                    "author": {
                        "@type": "Person",
                        "name": blog.author || "Offshore Minds Research"
                    },
                    "publisher": {
                        "@type": "Organization",
                        "name": "Offshore Minds",
                        "logo": {
                            "@type": "ImageObject",
                            "url": "https://offshoreminds.com/favicon.jpeg"
                        }
                    },
                    "datePublished": blog.date,
                    "dateModified": blog.date,
                    "articleSection": blog.category || "Financial Analysis",
                    "keywords": (blog.keywords && blog.keywords.length > 0 ? blog.keywords : ['Commercial Real Estate', 'Financial Modeling', 'CRE Analytics']).join(', '),
                    "inLanguage": "en-US"
                }}
            />

            {/* ── INSTITUTIONAL THOUGHT LEADERSHIP MASTHEAD ── */}
            <header className="pt-28 pb-10 lg:pt-32 lg:pb-12 border-b border-slate-200/80 dark:border-white/10 bg-gradient-to-b from-slate-50/90 via-white to-white dark:from-[#10132a] dark:via-bloom-dark dark:to-bloom-dark">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
                    {/* Breadcrumb Tracker */}
                    <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-6">
                        <Link to="/" className="hover:text-bloom-primary transition-colors">Home</Link>
                        <ChevronRight size={13} className="text-slate-400" />
                        <Link to="/blogs" className="hover:text-bloom-primary transition-colors">Insights &amp; Thought Leadership</Link>
                        <ChevronRight size={13} className="text-slate-400" />
                        <span className="text-bloom-primary dark:text-bloom-secondary font-semibold truncate max-w-[240px] sm:max-w-none">
                            {blog.category || 'Executive Insight'}
                        </span>
                    </nav>

                    {/* Category Pill & Meta Strip */}
                    <div className="flex flex-wrap items-center gap-3 mb-5">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bloom-primary/10 dark:bg-bloom-primary/20 border border-bloom-primary/25 text-bloom-primary dark:text-bloom-secondary text-[11px] font-bold uppercase tracking-widest">
                            <Sparkles size={11} />
                            {blog.category || 'Thought Leadership'}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <Calendar size={13} />
                            {blog.date}
                        </span>
                        <span className="text-slate-300 dark:text-slate-700">•</span>
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                            <Clock size={13} />
                            {readTime}
                        </span>
                    </div>

                    {/* Title */}
                    <h1 className="font-heading text-3xl sm:text-4xl lg:text-[46px] font-extrabold text-slate-900 dark:text-white tracking-tight leading-[1.12] max-w-4xl mb-5">
                        {blog.title}
                    </h1>

                    {/* Lead Subtitle / Excerpt */}
                    {blog.excerpt && (
                        <p className="text-base sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl mb-8 font-light">
                            {blog.excerpt}
                        </p>
                    )}

                    {/* Author & Quick-Share Toolbar */}
                    <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-200/80 dark:border-white/10">
                        <div className="flex items-center gap-3.5">
                            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-bloom-primary to-bloom-blue flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-sm">
                                {(blog.author || 'OM')[0].toUpperCase()}
                            </div>
                            <div className="text-sm">
                                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                                    <span>{blog.author || 'Offshore Minds Research'}</span>
                                    <span className="hidden sm:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                                        Research Team
                                    </span>
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                    Commercial Real Estate &amp; Financial Advisory
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <span className="hidden sm:inline text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                                Share
                            </span>
                            <button
                                onClick={() => handleShare('linkedin')}
                                title="Share on LinkedIn"
                                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-[#0A66C2] hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                            >
                                <Linkedin size={16} />
                            </button>
                            <button
                                onClick={() => handleShare('twitter')}
                                title="Share on X"
                                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                            >
                                <Twitter size={16} />
                            </button>
                            <button
                                onClick={() => handleShare('copy')}
                                title="Copy Link"
                                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-bloom-primary hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                            >
                                {copied ? <Check size={16} className="text-emerald-500" /> : <Link2 size={16} />}
                            </button>
                            <button
                                onClick={() => window.print()}
                                title="Print / Save as PDF"
                                className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:text-bloom-primary hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                            >
                                <Printer size={16} />
                            </button>
                            <button
                                onClick={toggleBookmark}
                                title={isBookmarked ? 'Remove Bookmark' : 'Bookmark Article'}
                                className={`p-2 rounded-lg transition-colors ${
                                    isBookmarked
                                        ? 'text-bloom-primary bg-bloom-primary/10'
                                        : 'text-slate-500 dark:text-slate-400 hover:text-bloom-primary hover:bg-slate-100 dark:hover:bg-white/5'
                                }`}
                            >
                                <Bookmark size={16} className={isBookmarked ? 'fill-bloom-primary' : ''} />
                            </button>
                        </div>
                    </div>

                    {/* Framed Cover Visual */}
                    <div className="mt-8 rounded-2xl overflow-hidden border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-white/5 shadow-lg">
                        <img
                            src={resolveBlogImage(blog.image)}
                            alt={blog.title}
                            onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = defaultCover;
                            }}
                            className="w-full h-[240px] sm:h-[380px] lg:h-[460px] object-cover"
                        />
                        <div className="px-4 py-2.5 bg-slate-50 dark:bg-white/[0.03] border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                            <span>Offshore Minds Research · {blog.category || 'Market Intelligence'}</span>
                            <span className="font-mono">{readTime}</span>
                        </div>
                    </div>
                </div>
            </header>

            {/* ── MAIN THREE-ZONE INSTITUTIONAL READER ── */}
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl pt-12 lg:pt-14">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">

                    {/* Left Sticky Utility Rail (Desktop only) */}
                    <aside className="hidden lg:flex lg:col-span-1 flex-col items-center gap-3 sticky top-28 self-start">
                        <button
                            onClick={handleLikeClick}
                            disabled={hasLiked}
                            title="Approve / Like Insight"
                            className={`w-11 h-11 rounded-2xl border flex flex-col items-center justify-center transition-all ${
                                hasLiked
                                    ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/40 text-rose-500'
                                    : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-rose-300 hover:text-rose-500'
                            }`}
                        >
                            <Heart size={15} className={hasLiked ? 'fill-rose-500' : ''} />
                            <span className="text-[10px] font-bold leading-none mt-1">{likes}</span>
                        </button>

                        <button
                            onClick={scrollToComments}
                            title="Jump to Discussion"
                            className="w-11 h-11 rounded-2xl border bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:border-bloom-blue/40 hover:text-bloom-blue flex flex-col items-center justify-center transition-all"
                        >
                            <MessageCircle size={15} />
                            <span className="text-[10px] font-bold leading-none mt-1">{commentsCount}</span>
                        </button>

                        <div className="w-6 h-px bg-slate-200 dark:bg-white/10 my-1" />

                        <button
                            onClick={() => handleShare('linkedin')}
                            title="Share on LinkedIn"
                            className="w-10 h-10 rounded-xl border bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-[#0A66C2] hover:border-[#0A66C2]/40 flex items-center justify-center transition-all"
                        >
                            <Linkedin size={15} />
                        </button>

                        <button
                            onClick={() => handleShare('copy')}
                            title="Copy Link"
                            className="w-10 h-10 rounded-xl border bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-bloom-primary hover:border-bloom-primary/40 flex items-center justify-center transition-all"
                        >
                            {copied ? <Check size={15} className="text-emerald-500" /> : <Link2 size={15} />}
                        </button>

                        <button
                            onClick={toggleBookmark}
                            title={isBookmarked ? 'Saved' : 'Save Insight'}
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all ${
                                isBookmarked
                                    ? 'bg-bloom-primary/10 border-bloom-primary/40 text-bloom-primary'
                                    : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-bloom-primary'
                            }`}
                        >
                            <Bookmark size={15} className={isBookmarked ? 'fill-bloom-primary' : ''} />
                        </button>
                    </aside>

                    {/* Center Main Content Column (7 cols) */}
                    <main className="lg:col-span-7 min-w-0">

                        {/* Executive Key Takeaways Box (Newmark-inspired) */}
                        {keyTakeaways.length > 0 && (
                            <div className="mb-10 p-6 sm:p-7 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/10 border-l-4 border-l-bloom-primary shadow-sm">
                                <div className="flex items-center justify-between gap-3 mb-4">
                                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary">
                                        <ListChecks size={15} />
                                        <span>Key Takeaways</span>
                                    </div>
                                    <span className="text-[11px] font-mono text-slate-400">
                                        Executive Brief
                                    </span>
                                </div>
                                <ul className="space-y-2.5">
                                    {keyTakeaways.map((item, idx) => (
                                        <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                                            <span className="w-5 h-5 rounded-full bg-bloom-primary/15 text-bloom-primary dark:text-bloom-secondary font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                                {idx + 1}
                                            </span>
                                            {item.id ? (
                                                <button
                                                    type="button"
                                                    onClick={() => scrollToHeading(item.id)}
                                                    className="text-left font-medium hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors"
                                                >
                                                    {item.text}
                                                </button>
                                            ) : (
                                                <span className="font-medium">{item.text}</span>
                                            )}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Article Body Content */}
                        <article className="min-w-0">
                            <BlogRenderer content={blog.content} />

                            {/* Tags Section */}
                            {blog.keywords && blog.keywords.length > 0 && (
                                <div className="mt-10 pt-6 border-t border-slate-200 dark:border-white/10">
                                    <div className="flex flex-wrap gap-2">
                                        {blog.keywords.map((keyword, idx) => (
                                            <span
                                                key={idx}
                                                className="text-xs font-medium bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:border-bloom-primary/40 transition-colors"
                                            >
                                                #{keyword}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Engagement & Reaction Bar */}
                            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-white/10">
                                <div className="flex items-center justify-between flex-wrap gap-4">
                                    <div className="flex items-center gap-3">
                                        {/* Like / Unlike Button */}
                                        <div className="relative flex items-center gap-1" ref={likePopoverRef}>
                                            <button
                                                id="like-btn"
                                                onClick={handleLikeClick}
                                                disabled={hasLiked}
                                                className={`group flex items-center gap-2 px-4 py-2 rounded-full border transition-all duration-300 font-semibold text-sm ${
                                                    hasLiked
                                                        ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/40 text-rose-600 dark:text-rose-400 cursor-default'
                                                        : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-bloom-text-muted hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600 dark:hover:bg-rose-500/10'
                                                }`}
                                                aria-label="Like this insight"
                                            >
                                                <Heart
                                                    size={16}
                                                    className={`transition-all duration-300 ${
                                                        hasLiked ? 'fill-rose-500 text-rose-500' : 'group-hover:text-rose-500'
                                                    } ${likeAnimate ? 'scale-125' : 'scale-100'}`}
                                                />
                                                <span className="font-bold">{likes}</span>
                                                {hasLiked && <span className="text-xs opacity-75">Liked</span>}
                                            </button>

                                            {hasLiked && myLikeDocId && (
                                                <button
                                                    id="unlike-btn"
                                                    onClick={handleUnlike}
                                                    title="Undo like"
                                                    className="p-1.5 rounded-full text-rose-500/60 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"
                                                >
                                                    <X size={14} />
                                                </button>
                                            )}

                                            {/* Name Popover */}
                                            {showLikePopover && (
                                                <div className="absolute left-0 bottom-14 bg-white dark:bg-bloom-dark border border-slate-200 dark:border-white/15 rounded-2xl p-4 shadow-2xl w-72 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
                                                    <div className="flex justify-between items-center mb-3">
                                                        <span className="text-xs font-bold text-slate-800 dark:text-white uppercase tracking-wider">
                                                            Acknowledge Author
                                                        </span>
                                                        <button onClick={() => setShowLikePopover(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                                                            <X size={14} />
                                                        </button>
                                                    </div>
                                                    <input
                                                        type="text"
                                                        value={likeName}
                                                        onChange={e => setLikeName(e.target.value)}
                                                        onKeyDown={e => e.key === 'Enter' && handleLikeConfirm()}
                                                        placeholder="Your name or firm"
                                                        autoFocus
                                                        className="w-full bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-bloom-primary transition-all mb-3"
                                                    />
                                                    <button
                                                        onClick={handleLikeConfirm}
                                                        disabled={isLiking}
                                                        className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-500 text-white font-bold text-sm hover:shadow-md transition-all disabled:opacity-50"
                                                    >
                                                        <Heart size={14} className="fill-white" />
                                                        {isLiking ? 'Confirming...' : 'Approve Insight'}
                                                    </button>
                                                </div>
                                            )}
                                        </div>

                                        {/* Comment Counter Jump Button */}
                                        <button
                                            onClick={scrollToComments}
                                            className="flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-bloom-text-muted hover:border-bloom-blue/40 hover:text-bloom-blue transition-all font-semibold text-sm"
                                        >
                                            <MessageCircle size={16} />
                                            <span>{commentsCount}</span>
                                            <span className="hidden sm:inline text-xs opacity-70">Comments</span>
                                        </button>
                                    </div>

                                    {/* Social Share Menu */}
                                    <div className="relative">
                                        <button
                                            onClick={() => setShowShareMenu(prev => !prev)}
                                            className="flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-bloom-text-muted hover:border-bloom-primary/40 hover:text-bloom-primary transition-all font-semibold text-sm"
                                        >
                                            <Share2 size={16} />
                                            <span>Share</span>
                                        </button>
                                        {showShareMenu && (
                                            <div className="absolute right-0 bottom-14 bg-white dark:bg-bloom-dark border border-slate-200 dark:border-white/15 rounded-2xl p-2.5 shadow-2xl w-52 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200">
                                                <div className="flex justify-between items-center px-3 py-1.5 mb-1 border-b border-slate-100 dark:border-white/10 text-xs font-bold text-slate-400 uppercase tracking-wider">
                                                    Share Post
                                                    <button onClick={() => setShowShareMenu(false)} className="hover:text-slate-600"><X size={13} /></button>
                                                </div>
                                                <button
                                                    onClick={() => handleShare('linkedin')}
                                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 text-sm text-slate-700 dark:text-slate-200 transition-colors"
                                                >
                                                    <div className="w-7 h-7 bg-[#0A66C2]/15 text-[#0A66C2] rounded-lg flex items-center justify-center"><Linkedin size={15} /></div>
                                                    LinkedIn
                                                </button>
                                                <button
                                                    onClick={() => handleShare('twitter')}
                                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 text-sm text-slate-700 dark:text-slate-200 transition-colors"
                                                >
                                                    <div className="w-7 h-7 bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white rounded-lg flex items-center justify-center"><Twitter size={15} /></div>
                                                    X / Twitter
                                                </button>
                                                <button
                                                    onClick={() => handleShare('facebook')}
                                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 text-sm text-slate-700 dark:text-slate-200 transition-colors"
                                                >
                                                    <div className="w-7 h-7 bg-[#1877F2]/15 text-[#1877F2] rounded-lg flex items-center justify-center"><Facebook size={15} /></div>
                                                    Facebook
                                                </button>
                                                <button
                                                    onClick={() => handleShare('copy')}
                                                    className="w-full flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 text-sm text-slate-700 dark:text-slate-200 transition-colors"
                                                >
                                                    <div className="w-7 h-7 bg-bloom-primary/15 text-bloom-primary rounded-lg flex items-center justify-center">
                                                        {copied ? <Check size={15} className="text-emerald-500" /> : <Link2 size={15} />}
                                                    </div>
                                                    {copied ? 'Copied!' : 'Copy Link'}
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Likers avatar strip */}
                                {likersList.length > 0 && (
                                    <div className="mt-4 flex items-center gap-3 flex-wrap">
                                        <div className="flex -space-x-2">
                                            {likersList.slice(0, 6).map((liker, idx) => (
                                                <div
                                                    key={liker.id || idx}
                                                    title={liker.name || 'Anonymous'}
                                                    className={`w-7 h-7 rounded-full bg-gradient-to-br ${avatarColor(liker.name)} flex items-center justify-center text-white text-[10px] font-bold border-2 border-white dark:border-bloom-dark shadow-sm`}
                                                    style={{ zIndex: likersList.length - idx }}
                                                >
                                                    {(liker.name || 'A')[0].toUpperCase()}
                                                </div>
                                            ))}
                                        </div>
                                        <p className="text-xs text-slate-500 dark:text-bloom-text-muted leading-tight">
                                            <Heart size={10} className="inline fill-rose-500 text-rose-500 mr-1" />
                                            {likersSummary}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </article>

                        {/* Previous / Next Article Navigation */}
                        {(prevPost || nextPost) && (
                            <nav aria-label="Article navigation" className="mt-10 pt-7 border-t border-slate-200 dark:border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:divide-x sm:divide-slate-200 dark:sm:divide-white/10">
                                <div className="min-w-0">
                                    {prevPost && (
                                        <Link
                                            to={`/blogs/${prevPost.slug || generateSlug(prevPost.title)}`}
                                            className="group block pr-2"
                                        >
                                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 group-hover:text-bloom-primary transition-colors mb-1.5">
                                                <ArrowLeft size={13} /> Previous Article
                                            </span>
                                            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-bloom-primary transition-colors line-clamp-2 leading-snug">
                                                {prevPost.title}
                                            </h4>
                                        </Link>
                                    )}
                                </div>
                                <div className="min-w-0 sm:pl-6 sm:text-right">
                                    {nextPost && (
                                        <Link
                                            to={`/blogs/${nextPost.slug || generateSlug(nextPost.title)}`}
                                            className="group block pl-2"
                                        >
                                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 group-hover:text-bloom-primary transition-colors mb-1.5 sm:justify-end">
                                                Next Article <ArrowRight size={13} />
                                            </span>
                                            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-bloom-primary transition-colors line-clamp-2 leading-snug">
                                                {nextPost.title}
                                            </h4>
                                        </Link>
                                    )}
                                </div>
                            </nav>
                        )}

                        {/* Author Profile Bio Box */}
                        <div className="mt-10 p-6 sm:p-7 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center sm:items-start gap-5">
                            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-bloom-primary via-bloom-blue to-purple-600 flex items-center justify-center text-white font-black text-xl shrink-0 shadow-md">
                                {(blog.author || 'OM')[0].toUpperCase()}
                            </div>
                            <div className="text-center sm:text-left">
                                <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
                                    <h3 className="font-extrabold text-base text-slate-900 dark:text-white">{blog.author || 'Offshore Minds Research'}</h3>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-bloom-primary/10 text-bloom-primary uppercase border border-bloom-primary/20">Institutional Author</span>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-bloom-text-muted mb-2.5">Specialized Real Estate Financial Analysis & Underwriting Division</p>
                                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                    Authoring rigorous financial research, DCF waterfall sensitivities, and institutional property market insights for private equity principals and asset managers across North America.
                                </p>
                            </div>
                        </div>

                        {/* Discussion / Comments Section */}
                        <section ref={commentSectionRef} className="mt-12 scroll-mt-24">
                            <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-slate-900 dark:text-white">
                                <div className="w-9 h-9 bg-bloom-blue/10 text-bloom-blue rounded-xl flex items-center justify-center">
                                    <MessageCircle size={18} />
                                </div>
                                Executive Discussion
                                <span className="text-sm font-normal text-slate-400">({commentsCount})</span>
                            </h2>

                            {/* Comment Form */}
                            <form
                                onSubmit={handleCommentSubmit}
                                className="mb-10 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-2xl p-6 sm:p-7"
                            >
                                <h3 className="text-xs font-bold text-bloom-blue uppercase tracking-wider mb-4">Contribute Insight</h3>
                                <div className="grid sm:grid-cols-2 gap-4 mb-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-600 dark:text-gray-400 mb-1.5">Name / Title (Optional)</label>
                                        <input
                                            type="text"
                                            value={commentName}
                                            onChange={e => setCommentName(e.target.value)}
                                            placeholder="e.g. Portfolio Manager, Dallas"
                                            className="w-full bg-white dark:bg-bloom-dark/60 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-bloom-primary transition-all"
                                        />
                                    </div>
                                    <div className="sm:flex sm:items-end">
                                        <p className="text-xs text-slate-500 dark:text-bloom-text-muted">
                                            Posting as <strong className="text-slate-800 dark:text-white">{commentName.trim() || 'Anonymous Reader'}</strong>. Professional discourse only.
                                        </p>
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <label className="block text-xs font-semibold text-slate-600 dark:text-gray-400 mb-1.5">Observation / Question *</label>
                                    <textarea
                                        value={commentText}
                                        onChange={e => setCommentText(e.target.value)}
                                        required
                                        rows="3"
                                        placeholder="Add your market commentary or discuss thesis assumptions..."
                                        className="w-full bg-white dark:bg-bloom-dark/60 border border-slate-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 resize-y focus:outline-none focus:border-bloom-primary transition-all"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={isCommenting || !commentText.trim()}
                                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-bold text-sm hover:shadow-lg transition-all disabled:opacity-50"
                                >
                                    {isCommenting ? (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    ) : (
                                        <Send size={15} />
                                    )}
                                    {isCommenting ? 'Submitting...' : 'Post Commentary'}
                                </button>
                            </form>

                            {/* Comment List */}
                            <div className="space-y-4">
                                {comments.length === 0 ? (
                                    <div className="text-center py-10 rounded-2xl border border-dashed border-slate-200 dark:border-white/10 text-slate-400">
                                        <MessageCircle size={32} className="mx-auto mb-2 opacity-40" />
                                        <p className="text-sm font-medium">No commentary submitted yet. Share the first perspective.</p>
                                    </div>
                                ) : (
                                    comments.map((comment) => {
                                        const isMine = myCommentIds.includes(comment.id);
                                        const isEditing = editingCommentId === comment.id;

                                        return (
                                            <div
                                                key={comment.id}
                                                className="group p-5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] rounded-2xl hover:border-slate-300 dark:hover:border-white/20 transition-all flex gap-4"
                                            >
                                                <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${avatarColor(comment.name)} flex items-center justify-center text-white font-bold text-sm shrink-0`}>
                                                    {(comment.name || 'G')[0].toUpperCase()}
                                                </div>

                                                <div className="flex-1 min-w-0">
                                                    <div className="flex items-center justify-between gap-3 mb-1.5 flex-wrap">
                                                        <div className="flex items-baseline gap-2.5">
                                                            <span className="font-bold text-slate-900 dark:text-white text-sm">{comment.name || 'Guest'}</span>
                                                            <span className="text-xs text-slate-400">{timeAgo(comment.createdAt)}</span>
                                                        </div>

                                                        {isMine && !isEditing && (
                                                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                <button
                                                                    onClick={() => handleStartEditComment(comment)}
                                                                    className="p-1 rounded text-slate-400 hover:text-bloom-primary transition-colors"
                                                                    title="Edit"
                                                                >
                                                                    <Edit2 size={13} />
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDeleteComment(comment.id)}
                                                                    className="p-1 rounded text-slate-400 hover:text-rose-500 transition-colors"
                                                                    title="Delete"
                                                                >
                                                                    <Trash2 size={13} />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>

                                                    {isEditing ? (
                                                        <div className="space-y-2">
                                                            <textarea
                                                                value={editingCommentText}
                                                                onChange={e => setEditingCommentText(e.target.value)}
                                                                rows="3"
                                                                className="w-full bg-white dark:bg-bloom-dark/60 border border-bloom-primary/50 rounded-xl px-4 py-2 text-sm text-slate-900 dark:text-white resize-y focus:outline-none"
                                                            />
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => handleSaveEditComment(comment.id)}
                                                                    className="px-3.5 py-1.5 rounded-lg bg-bloom-primary text-bloom-dark font-bold text-xs"
                                                                >
                                                                    Save Changes
                                                                </button>
                                                                <button
                                                                    onClick={() => { setEditingCommentId(null); setEditingCommentText(''); }}
                                                                    className="px-3.5 py-1.5 rounded-lg bg-slate-200 dark:bg-white/10 text-xs font-semibold"
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed break-words">{comment.text}</p>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        </section>
                    </main>

                    {/* Right Sidebar (~33% -> 4 cols, Sticky) */}
                    <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 self-start">

                        {/* Block 0: Interactive Table of Contents ("In This Report") */}
                        {headings.length > 0 && (
                            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/10">
                                <div className="flex items-center gap-3 mb-4">
                                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white shrink-0">
                                        In This Report
                                    </h3>
                                    <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
                                </div>
                                <nav aria-label="Table of contents" className="space-y-1 max-h-72 overflow-y-auto pr-1">
                                    {headings.map((h, idx) => {
                                        const isActive = activeHeadingId === h.id;
                                        return (
                                            <button
                                                key={`${h.id}-${idx}`}
                                                type="button"
                                                onClick={() => scrollToHeading(h.id)}
                                                className={`w-full text-left text-xs py-1.5 px-2.5 rounded-lg transition-all flex items-start gap-2 ${
                                                    h.level === 3 ? 'pl-5' : ''
                                                } ${
                                                    isActive
                                                        ? 'bg-bloom-primary/10 text-bloom-primary dark:text-bloom-secondary font-bold'
                                                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'
                                                }`}
                                            >
                                                <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${isActive ? 'bg-bloom-primary' : 'bg-slate-300 dark:bg-white/20'}`} />
                                                <span className="line-clamp-2 leading-snug">{h.text}</span>
                                            </button>
                                        );
                                    })}
                                </nav>
                            </div>
                        )}

                        {/* Block 1: Key Topics & SEO Keywords Card */}
                        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/10">
                            <div className="flex items-center gap-3 mb-4">
                                <h3 className="text-base font-extrabold text-slate-900 dark:text-white shrink-0">
                                    Key Topics &amp; Tags
                                </h3>
                                <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {(blog.keywords && blog.keywords.length > 0
                                    ? blog.keywords
                                    : ['Commercial Real Estate', 'Financial Modeling', 'CRE Analytics', 'Institutional Advisory', 'Asset Management']
                                ).map((tag, idx) => (
                                    <span
                                        key={idx}
                                        className="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-white/5 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-white/10 hover:border-bloom-primary/50 hover:text-bloom-primary transition-colors"
                                    >
                                        #{tag}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Block 2: Related Articles */}
                        {relatedPosts.length > 0 && (
                            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/10">
                                <div className="flex items-center gap-3 mb-5">
                                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white shrink-0">
                                        Related Articles
                                    </h3>
                                    <div className="flex-1 h-px bg-slate-200 dark:bg-white/10" />
                                </div>

                                <div className="space-y-4">
                                    {relatedPosts.map((post) => (
                                        <Link
                                            key={post.id}
                                            to={`/blogs/${post.slug || generateSlug(post.title)}`}
                                            className="group flex items-center gap-3.5"
                                        >
                                            <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
                                                <img
                                                    src={resolveBlogImage(post.image)}
                                                    alt={post.title}
                                                    onError={(e) => {
                                                        e.currentTarget.onerror = null;
                                                        e.currentTarget.src = defaultCover;
                                                    }}
                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <h4 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-bloom-primary transition-colors line-clamp-2 leading-snug mb-1">
                                                    {post.title}
                                                </h4>
                                                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                                                    <Calendar size={11} />
                                                    <span>{post.date}</span>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Block 3: Institutional Pod Services CTA Block */}
                        <div className="relative overflow-hidden p-6 rounded-2xl bg-gradient-to-br from-bloom-primary/15 via-bloom-blue/10 to-purple-600/10 border border-bloom-primary/30 shadow-sm">
                            <div className="absolute top-0 right-0 w-28 h-28 bg-bloom-primary/20 rounded-full blur-2xl pointer-events-none"></div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-bloom-primary px-2.5 py-0.5 rounded-full bg-bloom-primary/10 border border-bloom-primary/20 inline-block mb-2.5">
                                Underwriting Support
                            </span>
                            <h3 className="text-base font-extrabold text-slate-900 dark:text-white mb-2 leading-snug">
                                Need High-Precision Real Estate Financial Models?
                            </h3>
                            <p className="text-xs text-slate-600 dark:text-bloom-text-muted leading-relaxed mb-4">
                                Deploy dedicated analyst pods trained on multi-tier waterfalls, Argus Enterprise, and debt sizing in under 48 hours.
                            </p>
                            <Link
                                to="/contact"
                                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue text-white font-bold text-xs hover:shadow-lg transition-all"
                            >
                                Schedule Strategy Call <ArrowRight size={13} />
                            </Link>
                        </div>
                    </aside>
                </div>
            </div>

            {/* ── BOTTOM RELATED INSIGHTS DISCOVERY GRID (Newmark-style) ── */}
            {relatedPosts.length > 0 && (
                <section className="mt-20 pt-16 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.015]">
                    <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-6xl">
                        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
                            <div>
                                <span className="text-xs font-mono uppercase tracking-widest text-bloom-primary dark:text-bloom-secondary font-bold block mb-1.5">
                                    Continue Reading
                                </span>
                                <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                                    Related Insights &amp; Research
                                </h2>
                            </div>
                            <Link
                                to="/blogs"
                                className="inline-flex items-center gap-1.5 text-sm font-bold text-bloom-primary dark:text-bloom-secondary hover:underline"
                            >
                                View All Insights <ArrowUpRight size={15} />
                            </Link>
                        </div>

                        <div className="grid md:grid-cols-3 gap-6">
                            {relatedPosts.map((post) => (
                                <Link
                                    key={post.id}
                                    to={`/blogs/${post.slug || generateSlug(post.title)}`}
                                    className="group rounded-2xl bg-white dark:bg-white/[0.03] border border-slate-200/90 dark:border-white/10 overflow-hidden hover:border-bloom-primary/50 hover:-translate-y-1 transition-all shadow-sm flex flex-col"
                                >
                                    <div className="h-44 overflow-hidden bg-slate-100 dark:bg-white/5">
                                        <img
                                            src={resolveBlogImage(post.image)}
                                            alt={post.title}
                                            onError={(e) => {
                                                e.currentTarget.onerror = null;
                                                e.currentTarget.src = defaultCover;
                                            }}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                        />
                                    </div>
                                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                                <span className="uppercase tracking-wider text-bloom-primary dark:text-bloom-secondary">
                                                    {post.category || 'Insight'}
                                                </span>
                                                <span>{post.date}</span>
                                            </div>
                                            <h3 className="font-heading text-base font-bold text-slate-900 dark:text-white group-hover:text-bloom-primary transition-colors line-clamp-2 leading-snug">
                                                {post.title}
                                            </h3>
                                            {post.excerpt && (
                                                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                                                    {post.excerpt}
                                                </p>
                                            )}
                                        </div>
                                        <div className="pt-2 inline-flex items-center gap-1.5 text-xs font-bold text-bloom-primary dark:text-bloom-secondary">
                                            <span>Read Insight</span>
                                            <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
};

export default BlogDetail;
