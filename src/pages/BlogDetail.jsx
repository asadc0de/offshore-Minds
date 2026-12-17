import { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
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
    Trash2, Edit2, Clock, BookOpen, ChevronRight, ChevronLeft, ChevronDown,
    Sparkles, ArrowRight, ArrowUpRight, CheckCircle2, Bookmark,
    Printer, Mail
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

const decodeHtmlEntities = (str = '') =>
    str
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/&nbsp;/gi, ' ');

const extractHeadings = (html) => {
    if (!html) return [];
    const headings = [];
    const regex = /<h([23])[^>]*>(.*?)<\/h\1>/gi;
    let match;
    while ((match = regex.exec(html)) !== null) {
        const level = parseInt(match[1], 10);
        const text = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, '').trim());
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

    // Subscribe Modal, Featured Insights Carousel & Get in Touch
    const [showSubscribeModal, setShowSubscribeModal] = useState(false);
    const [subFirstName, setSubFirstName]             = useState('');
    const [subLastName, setSubLastName]               = useState('');
    const [subscribeEmail, setSubscribeEmail]         = useState('');
    const [submittingSub, setSubmittingSub]           = useState(false);
    const [subscribed, setSubscribed]                 = useState(false);
    const [featuredOffset, setFeaturedOffset]         = useState(0);
    const [inquiryTopic, setInquiryTopic]             = useState('');
    const [inquiryStep, setInquiryStep]               = useState(1);
    const [inquirySending, setInquirySending]         = useState(false);
    const [inquirySent, setInquirySent]               = useState(false);
    const [inquiryForm, setInquiryForm]               = useState({
        firstName: '',
        lastName: '',
        company: '',
        jobTitle: '',
        email: '',
        phone: '',
        message: '',
        subscribeUpdates: true,
        agreePolicy: false,
    });

    const handleInquiryTopicChange = (val) => {
        setInquiryTopic(val);
        if (val) {
            setInquirySent(false);
            setInquiryStep(2);
        } else {
            setInquiryStep(1);
        }
    };

    const handleInquirySubmit = async (e) => {
        e.preventDefault();
        if (!inquiryForm.firstName.trim() || !inquiryForm.lastName.trim() || !inquiryForm.email.trim() || !inquiryForm.message.trim() || !inquiryForm.agreePolicy) {
            return;
        }
        setInquirySending(true);
        try {
            await addDoc(collection(db, 'inquiries'), {
                topic: inquiryTopic || 'General Inquiry',
                ...inquiryForm,
                sourceBlog: blog?.title || id,
                createdAt: serverTimestamp(),
            });
        } catch (err) {
            console.warn('Inquiry Firestore write fallback:', err?.message);
        } finally {
            setInquirySending(false);
            setInquirySent(true);
        }
    };

    const handleSubscribeSubmit = async (e) => {
        e.preventDefault();
        if (!subFirstName.trim() || !subLastName.trim() || !subscribeEmail.trim()) return;
        setSubmittingSub(true);
        try {
            await addDoc(collection(db, 'newsletterSubscribers'), {
                firstName: subFirstName.trim(),
                lastName: subLastName.trim(),
                email: subscribeEmail.trim().toLowerCase(),
                sourceBlog: blog?.title || id,
                createdAt: serverTimestamp(),
            });
        } catch (err) {
            console.warn('Subscriber Firestore write fallback:', err?.message);
        } finally {
            setSubmittingSub(false);
            setSubscribed(true);
            setTimeout(() => {
                setShowSubscribeModal(false);
            }, 1400);
        }
    };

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
    const SEO_TOPIC_LINKS = [
        { label: blog.category || 'CRE Market Intelligence', to: '/services/analytics-services' },
        { label: 'Institutional Financial Modeling', to: '/services/financial-modeling' },
        { label: 'Real Estate Underwriting & Valuation', to: '/services/financial-services' },
        { label: 'Asset Management & Portfolio Ops', to: '/services/asset-management' },
    ];
    const relatedTopicButtons = (
        blog.keywords && blog.keywords.length > 0
            ? blog.keywords.slice(0, 3).map((kw, idx) => {
                  const lower = kw.toLowerCase();
                  let to = '/services';
                  if (lower.includes('model') || lower.includes('dcf') || lower.includes('waterfall')) to = '/services/financial-modeling';
                  else if (lower.includes('analytic') || lower.includes('ai') || lower.includes('data')) to = '/services/analytics-services';
                  else if (lower.includes('account') || lower.includes('audit') || lower.includes('tax')) to = '/services/accounting-services';
                  else if (lower.includes('asset') || lower.includes('portfolio')) to = '/services/asset-management';
                  else if (lower.includes('underwrit') || lower.includes('financ') || lower.includes('cre')) to = '/services/financial-services';
                  else to = SEO_TOPIC_LINKS[idx % SEO_TOPIC_LINKS.length].to;
                  return { label: kw, to };
              })
            : SEO_TOPIC_LINKS.slice(0, 3)
    );
    const allOtherPosts = blogsData.filter(
        (b) => b.id.toString() !== blog.id.toString() && generateSlug(b.title) !== id
    );
    const featuredSlice = allOtherPosts.length > 0
        ? Array.from({ length: Math.min(3, allOtherPosts.length) }, (_, idx) =>
            allOtherPosts[(featuredOffset + idx) % allOtherPosts.length]
          )
        : [];

    return (
        <div className="bg-white dark:bg-bloom-dark min-h-screen text-slate-900 dark:text-white transition-colors duration-300">
            {/* Top Reading Progress Bar */}
            <div className="fixed top-0 left-0 w-full h-1 bg-slate-200/70 dark:bg-white/10 z-50">
                <div
                    className="h-full bg-[#102A4C] dark:bg-bloom-primary transition-all duration-150 ease-out"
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

            {/* ── 1. EXACT NEWMARK-STYLE SPLIT HERO (9 cols Left + Bar | 3 cols Right Flush Image) ── */}
            <header className="pt-20 lg:pt-[84px] bg-white dark:bg-bloom-dark border-b border-slate-200/80 dark:border-white/10">
                <div className="w-full grid grid-cols-1 lg:grid-cols-12 items-stretch">
                    {/* Left Column (9 cols): Breadcrumb, Serif Title, Date + Bottom Logo-Navy Action Bar */}
                    <div className="lg:col-span-9 flex flex-col justify-between min-w-0">
                        {/* Top Title & Breadcrumb Area */}
                        <div className="px-5 sm:px-10 lg:pl-14 xl:pl-20 lg:pr-12 py-10 sm:py-14 lg:py-16 flex-1 flex flex-col justify-between">
                            <nav aria-label="Breadcrumb" className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400 mb-10">
                                <Link to="/blogs" className="underline underline-offset-4 hover:text-[#102A4C] dark:hover:text-bloom-secondary transition-colors">
                                    Insights
                                </Link>
                                <ChevronRight size={12} className="text-slate-400" />
                                <Link to="/blogs" className="underline underline-offset-4 hover:text-[#102A4C] dark:hover:text-bloom-secondary transition-colors">
                                    {blog.category || 'Thought Leadership'}
                                </Link>
                                <ChevronRight size={12} className="text-slate-400" />
                                <span className="text-slate-700 dark:text-slate-200 truncate max-w-[220px] sm:max-w-md">
                                    {blog.title}
                                </span>
                            </nav>

                            <div className="my-auto py-2 space-y-5">
                                <h1 className="font-serif text-3xl sm:text-5xl lg:text-[52px] font-normal text-slate-900 dark:text-white tracking-tight leading-[1.12] max-w-3xl">
                                    {blog.title}
                                </h1>

                                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                                    <span>{blog.date}</span>
                                    <span className="text-slate-300 dark:text-slate-600">•</span>
                                    <span className="text-slate-500 dark:text-slate-400">{readTime}</span>
                                </div>
                            </div>

                            <div />
                        </div>

                        {/* Bottom Action & Share Bar (Spans Left 9 cols, Logo Deep Navy #102A4C) */}
                        <div className="bg-[#102A4C] dark:bg-[#0B1E38] text-white px-5 sm:px-10 lg:pl-14 xl:pl-20 lg:pr-10 h-16 flex items-center justify-between gap-4">
                            <a
                                href="#get-in-touch"
                                className="text-xs font-bold uppercase tracking-[0.16em] text-white underline underline-offset-4 hover:text-cyan-200 transition-colors"
                            >
                                Contact Us
                            </a>

                            <div className="flex items-center gap-3 sm:gap-4">
                                <span className="text-[11px] font-bold uppercase tracking-[0.15em] text-white/85">
                                    Share:
                                </span>
                                <button
                                    onClick={() => handleShare('linkedin')}
                                    title="Share on LinkedIn"
                                    className="p-1 text-white/90 hover:text-white transition-colors"
                                >
                                    <Linkedin size={16} />
                                </button>
                                <button
                                    onClick={() => handleShare('twitter')}
                                    title="Share on X"
                                    className="p-1 text-white/90 hover:text-white transition-colors"
                                >
                                    <Twitter size={16} />
                                </button>
                                <button
                                    onClick={() => handleShare('facebook')}
                                    title="Share on Facebook"
                                    className="p-1 text-white/90 hover:text-white transition-colors"
                                >
                                    <Facebook size={16} />
                                </button>
                                <button
                                    onClick={() => window.print()}
                                    title="Print / Save as PDF"
                                    className="p-1 text-white/90 hover:text-white transition-colors"
                                >
                                    <Printer size={16} />
                                </button>
                                <button
                                    onClick={() => handleShare('copy')}
                                    title="Copy Link"
                                    className="p-1 text-white/90 hover:text-white transition-colors"
                                >
                                    {copied ? <Check size={16} className="text-emerald-300" /> : <Link2 size={16} />}
                                </button>
                                <button
                                    onClick={toggleBookmark}
                                    title={isBookmarked ? 'Saved' : 'Bookmark Article'}
                                    className="p-1 text-white/90 hover:text-white transition-colors"
                                >
                                    <Bookmark size={16} className={isBookmarked ? 'fill-white' : ''} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right Flush-Right Image Panel (3 cols, full hero height beside title + bar) */}
                    <div className="lg:col-span-3 relative min-h-[280px] sm:min-h-[340px] lg:min-h-[430px] overflow-hidden">
                        <img
                            src={resolveBlogImage(blog.image)}
                            alt={blog.title}
                            onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = defaultCover;
                            }}
                            className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
                        />
                    </div>
                </div>
            </header>

            {/* ── 2. STARTING SECTION: LEFT SUBSCRIBE + RELATED BUTTONS & RIGHT OPENING INTRO ── */}
            <section className="container mx-auto px-5 sm:px-8 max-w-6xl pt-12 lg:pt-16 pb-10 border-b border-slate-200/80 dark:border-white/10">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                    {/* Left Stacked Rectangular Buttons (3 cols) */}
                    <div className="lg:col-span-3 space-y-3">
                        <button
                            type="button"
                            onClick={() => setShowSubscribeModal(true)}
                            className="w-full py-3.5 px-4 bg-[#102A4C] text-white border border-[#102A4C] text-[11px] font-bold uppercase tracking-[0.16em] hover:bg-bloom-primary hover:border-bloom-primary transition-colors text-center flex items-center justify-center gap-2 shadow-sm"
                        >
                            <Mail size={13} />
                            <span>{subscribed ? 'Subscribed ✓' : 'Subscribe'}</span>
                        </button>

                        {relatedTopicButtons.map((topic, idx) => (
                            <Link
                                key={`${topic.label}-${idx}`}
                                to={topic.to}
                                className={`group flex items-center justify-between gap-2 w-full py-3.5 px-4 border text-[11px] font-bold uppercase tracking-[0.11em] transition-all ${
                                    idx === 0
                                        ? 'bg-white dark:bg-transparent border-[#102A4C] dark:border-bloom-primary text-[#102A4C] dark:text-white ring-1 ring-[#102A4C] dark:ring-bloom-primary ring-offset-2 ring-offset-white dark:ring-offset-bloom-dark hover:!bg-[#102A4C] hover:!text-white dark:hover:!bg-bloom-primary'
                                        : 'bg-white dark:bg-transparent border-slate-300 dark:border-white/25 text-[#102A4C] dark:text-slate-200 hover:!border-[#102A4C] hover:!bg-[#102A4C] hover:!text-white dark:hover:!bg-bloom-primary dark:hover:!border-bloom-primary'
                                }`}
                            >
                                <span className="text-left leading-snug">{topic.label}</span>
                                <ArrowUpRight size={13} className="shrink-0 opacity-65 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                            </Link>
                        ))}
                    </div>

                    {/* Right Opening Executive Intro (9 cols) */}
                    <div className="lg:col-span-9 space-y-5">
                        <p className="text-lg sm:text-[21px] text-slate-800 dark:text-slate-100 leading-[1.75] font-normal">
                            {blog.excerpt ||
                                'Institutional real estate and financial leaders rely on disciplined underwriting, clean operational data, and scalable execution pods to outperform across market cycles.'}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400 pt-1">
                            <span>By {blog.author || 'Offshore Minds Research'}</span>
                            <span>•</span>
                            <span>{blog.category || 'Thought Leadership'}</span>
                            <span>•</span>
                            <span>{readTime}</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── 3. FULL-WIDTH EDITORIAL BLOG BODY (Readable Large Typography + Full-Width Charts) ── */}
            <div className="container mx-auto px-5 sm:px-8 max-w-6xl pt-12 lg:pt-14 pb-16">
                <main className="w-full min-w-0">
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
            </div>

            {/* ── 4. ENHANCED FEATURED INSIGHTS CAROUSEL ── */}
            {featuredSlice.length > 0 && (
                <section className="py-20 bg-gradient-to-b from-slate-50 to-white dark:from-white/[0.02] dark:to-bloom-dark border-t border-slate-200/80 dark:border-white/10">
                    <div className="container mx-auto px-5 sm:px-8 max-w-6xl">
                        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
                            <div className="space-y-1.5">
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-bloom-primary dark:text-bloom-secondary">
                                    <Sparkles size={12} />
                                    <span>Continue Exploring</span>
                                </span>
                                <h2 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                                    Featured Insights
                                </h2>
                            </div>
                            {allOtherPosts.length > 3 && (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFeaturedOffset((prev) => (prev - 1 + allOtherPosts.length) % allOtherPosts.length)
                                        }
                                        aria-label="Previous insights"
                                        className="w-10 h-10 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 flex items-center justify-center text-slate-700 dark:text-white hover:bg-[#102A4C] hover:text-white hover:border-[#102A4C] dark:hover:bg-bloom-primary dark:hover:border-bloom-primary transition-all shadow-sm"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setFeaturedOffset((prev) => (prev + 1) % allOtherPosts.length)
                                        }
                                        aria-label="Next insights"
                                        className="w-10 h-10 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 flex items-center justify-center text-slate-700 dark:text-white hover:bg-[#102A4C] hover:text-white hover:border-[#102A4C] dark:hover:bg-bloom-primary dark:hover:border-bloom-primary transition-all shadow-sm"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="grid md:grid-cols-3 gap-7">
                            {featuredSlice.map((post) => (
                                <Link
                                    key={post.id}
                                    to={`/blogs/${post.slug || generateSlug(post.title)}`}
                                    className="group rounded-3xl bg-white dark:bg-[#13172d] border border-slate-200/90 dark:border-white/10 overflow-hidden flex flex-col justify-between shadow-sm hover:shadow-2xl hover:shadow-bloom-primary/[0.08] hover:border-bloom-primary/50 hover:-translate-y-1.5 transition-all duration-300"
                                >
                                    <div>
                                        <div className="relative h-48 overflow-hidden bg-slate-100 dark:bg-white/5">
                                            <img
                                                src={resolveBlogImage(post.image)}
                                                alt={post.title}
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = defaultCover;
                                                }}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                            />
                                            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                                            <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-white/95 dark:bg-slate-900/90 backdrop-blur-md text-[#102A4C] dark:text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                                                {post.category || 'Thought Leadership'}
                                            </span>
                                        </div>
                                        <div className="p-6 space-y-3">
                                            <div className="flex items-center gap-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                                                <Calendar size={12} className="text-bloom-primary" />
                                                <span>{post.date}</span>
                                                <span>•</span>
                                                <span>{getReadingTime(post.content)}</span>
                                            </div>
                                            <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white group-hover:text-bloom-primary dark:group-hover:text-bloom-secondary transition-colors line-clamp-2 leading-snug">
                                                {post.title}
                                            </h3>
                                            {post.excerpt && (
                                                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                                                    {post.excerpt}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="px-6 pb-6 pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs font-bold text-[#102A4C] dark:text-bloom-secondary group-hover:text-bloom-primary transition-colors">
                                        <span>Read Full Insight</span>
                                        <span className="w-7 h-7 rounded-full bg-[#102A4C]/10 text-[#102A4C] dark:bg-white/10 dark:text-white group-hover:bg-bloom-primary group-hover:text-white flex items-center justify-center transition-colors">
                                            <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* ── 5. INTERACTIVE BRANDED "GET IN TOUCH" SECTION (Modern Offshore Minds UI) ── */}
            <section id="get-in-touch" className="relative overflow-hidden bg-gradient-to-br from-[#0B1E38] via-[#102A4C] to-[#173366] border-t border-white/10 text-white py-16 lg:py-20 scroll-mt-20">
                <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-bloom-primary/25 blur-[110px]" />
                <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-cyan-500/15 blur-[100px]" />

                <div className="container mx-auto px-5 sm:px-8 max-w-6xl relative z-10">
                    <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                        {/* Left Editorial Copy */}
                        <div className="lg:col-span-5 space-y-4 lg:pt-2">
                            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full !bg-[#183B6E] border border-cyan-400/35 text-[11px] font-mono font-bold uppercase tracking-widest !text-cyan-200 shadow-sm">
                                <Sparkles size={11} className="text-cyan-300" />
                                <span>Advisory &amp; Execution</span>
                            </span>
                            <h2 className="font-heading text-3xl sm:text-4xl font-extrabold tracking-tight !text-white">
                                Get in Touch
                            </h2>
                            <p className="text-sm sm:text-base text-slate-200/85 leading-relaxed max-w-md">
                                Connect with our accomplished team of real estate analysts, CPAs, and financial modelers. Select a topic to start a direct conversation.
                            </p>
                            <div className="pt-2 flex flex-wrap gap-4 text-xs text-white/75">
                                <span className="inline-flex items-center gap-1.5">
                                    <CheckCircle2 size={14} className="text-emerald-400" />
                                    Under 24h Response
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <CheckCircle2 size={14} className="text-emerald-400" />
                                    Dedicated Pod Matching
                                </span>
                            </div>
                        </div>

                        {/* Right Modern Elevated Glass Form Card */}
                        <div className="lg:col-span-7">
                            <div className="rounded-3xl bg-white/[0.08] backdrop-blur-xl border border-white/15 p-6 sm:p-8 shadow-2xl">
                                {inquirySent ? (
                                    <div className="py-8 text-center space-y-3">
                                        <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center mx-auto">
                                            <CheckCircle2 size={28} />
                                        </div>
                                        <h3 className="font-heading text-xl font-bold !text-white">
                                            Inquiry Received!
                                        </h3>
                                        <p className="text-sm text-slate-200/85 max-w-md mx-auto">
                                            Thank you, {inquiryForm.firstName}. Our {inquiryTopic || 'advisory'} team will reach out shortly.
                                        </p>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setInquirySent(false);
                                                setInquiryTopic('');
                                                setInquiryStep(1);
                                            }}
                                            className="mt-2 px-5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold uppercase tracking-wider text-white transition-colors"
                                        >
                                            Send Another Inquiry
                                        </button>
                                    </div>
                                ) : inquiryStep === 1 ? (
                                    <div className="space-y-4">
                                        <label className="block text-xs font-mono font-bold uppercase tracking-widest text-cyan-200">
                                            How can we help you?
                                        </label>
                                        <div className="flex flex-col sm:flex-row gap-3">
                                            <div className="relative flex-1">
                                                <select
                                                    value={inquiryTopic}
                                                    onChange={(e) => handleInquiryTopicChange(e.target.value)}
                                                    aria-label="Select your topic"
                                                    className="w-full appearance-none bg-white text-slate-900 text-sm pl-4 pr-10 py-3.5 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-bloom-primary font-medium shadow-sm cursor-pointer"
                                                >
                                                    <option value="">Select your topic...</option>
                                                    <option value="Real Estate Financial Analysis">Real Estate Financial Analysis</option>
                                                    <option value="Financial Modeling & Underwriting">Financial Modeling &amp; Underwriting</option>
                                                    <option value="Asset Management Support">Asset Management Support</option>
                                                    <option value="Real Estate Accounting">Real Estate Accounting</option>
                                                    <option value="Market Research & Analytics">Market Research &amp; Analytics</option>
                                                    <option value="Other">Other</option>
                                                </select>
                                                <ChevronDown
                                                    size={16}
                                                    className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#102A4C]"
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setInquiryStep(2)}
                                                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-bloom-primary/30 transition-all shrink-0"
                                            >
                                                <span>Continue</span>
                                                <ArrowRight size={14} />
                                            </button>
                                        </div>
                                        <div className="flex flex-wrap gap-2 pt-1">
                                            {['Financial Modeling', 'Underwriting Pods', 'CRE Accounting', 'AI Analytics'].map((chip) => (
                                                <button
                                                    key={chip}
                                                    type="button"
                                                    onClick={() => handleInquiryTopicChange(chip)}
                                                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-semibold text-white/90 transition-colors"
                                                >
                                                    {chip}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                ) : (
                                    <form onSubmit={handleInquirySubmit} className="space-y-4">
                                        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/15">
                                            <button
                                                type="button"
                                                onClick={() => setInquiryStep(1)}
                                                className="inline-flex items-center gap-1 text-xs font-bold text-cyan-200 hover:text-white transition-colors"
                                            >
                                                <ChevronLeft size={14} /> Back
                                            </button>
                                            <span className="px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold text-white">
                                                {inquiryTopic || 'General Inquiry'}
                                            </span>
                                        </div>

                                        <div className="grid sm:grid-cols-2 gap-3.5">
                                            <input
                                                type="text"
                                                required
                                                value={inquiryForm.firstName}
                                                onChange={(e) => setInquiryForm((p) => ({ ...p, firstName: e.target.value }))}
                                                placeholder="First Name *"
                                                className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-bloom-primary"
                                            />
                                            <input
                                                type="text"
                                                required
                                                value={inquiryForm.lastName}
                                                onChange={(e) => setInquiryForm((p) => ({ ...p, lastName: e.target.value }))}
                                                placeholder="Last Name *"
                                                className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-bloom-primary"
                                            />
                                            <input
                                                type="text"
                                                value={inquiryForm.company}
                                                onChange={(e) => setInquiryForm((p) => ({ ...p, company: e.target.value }))}
                                                placeholder="Company"
                                                className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-bloom-primary"
                                            />
                                            <input
                                                type="text"
                                                value={inquiryForm.jobTitle}
                                                onChange={(e) => setInquiryForm((p) => ({ ...p, jobTitle: e.target.value }))}
                                                placeholder="Job Title"
                                                className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-bloom-primary"
                                            />
                                            <input
                                                type="email"
                                                required
                                                value={inquiryForm.email}
                                                onChange={(e) => setInquiryForm((p) => ({ ...p, email: e.target.value }))}
                                                placeholder="Email *"
                                                className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-bloom-primary"
                                            />
                                            <input
                                                type="tel"
                                                value={inquiryForm.phone}
                                                onChange={(e) => setInquiryForm((p) => ({ ...p, phone: e.target.value }))}
                                                placeholder="Phone"
                                                className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-bloom-primary"
                                            />
                                        </div>

                                        <textarea
                                            required
                                            rows={3}
                                            value={inquiryForm.message}
                                            onChange={(e) => setInquiryForm((p) => ({ ...p, message: e.target.value }))}
                                            placeholder="Message *"
                                            className="w-full px-4 py-3 rounded-xl bg-white text-slate-900 placeholder-slate-400 text-sm resize-y focus:outline-none focus:ring-2 focus:ring-bloom-primary"
                                        />

                                        <div className="space-y-2 text-xs text-slate-200/90">
                                            <label className="flex items-start gap-2.5 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    checked={inquiryForm.subscribeUpdates}
                                                    onChange={(e) => setInquiryForm((p) => ({ ...p, subscribeUpdates: e.target.checked }))}
                                                    className="mt-0.5 rounded accent-bloom-primary"
                                                />
                                                <span>I would like to receive the latest research &amp; insights from Offshore Minds.</span>
                                            </label>
                                            <label className="flex items-start gap-2.5 cursor-pointer">
                                                <input
                                                    type="checkbox"
                                                    required
                                                    checked={inquiryForm.agreePolicy}
                                                    onChange={(e) => setInquiryForm((p) => ({ ...p, agreePolicy: e.target.checked }))}
                                                    className="mt-0.5 rounded accent-bloom-primary"
                                                />
                                                <span>
                                                    I agree to the{' '}
                                                    <Link to="/privacy-policy" className="underline text-cyan-200 hover:text-white">
                                                        Privacy Policy
                                                    </Link>{' '}
                                                    and consent to Offshore Minds processing my inquiry.*
                                                </span>
                                            </label>
                                        </div>

                                        <div className="flex justify-end pt-1">
                                            <button
                                                type="submit"
                                                disabled={inquirySending}
                                                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-bloom-primary to-bloom-blue hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-bloom-primary/30 transition-all disabled:opacity-60"
                                            >
                                                <span>{inquirySending ? 'Submitting...' : 'Submit Inquiry'}</span>
                                                <ArrowRight size={14} />
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── SUBSCRIBE POPUP MODAL ── */}
            {showSubscribeModal &&
                typeof document !== 'undefined' &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 backdrop-blur-md p-4"
                        onClick={() => setShowSubscribeModal(false)}
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#13162d] border border-slate-200 dark:border-white/15 shadow-2xl overflow-hidden text-slate-900 dark:text-white"
                        >
                            {/* Top Branded Strip */}
                            <div className="bg-gradient-to-r from-[#102A4C] via-[#173A69] to-bloom-primary px-7 py-6 text-white relative">
                                <button
                                    type="button"
                                    onClick={() => setShowSubscribeModal(false)}
                                    aria-label="Close subscribe modal"
                                    className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
                                >
                                    <X size={16} />
                                </button>
                                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-widest mb-3">
                                    <Mail size={11} />
                                    <span>Institutional Briefings</span>
                                </div>
                                <h3 className="font-serif text-2xl font-normal tracking-tight">
                                    Subscribe to Offshore Minds
                                </h3>
                                <p className="text-xs text-white/80 mt-1.5 leading-relaxed">
                                    Receive weekly CRE market research, financial modeling playbooks, and underwriting insights.
                                </p>
                            </div>

                            {subscribed ? (
                                <div className="p-8 text-center space-y-3">
                                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                                        <CheckCircle2 size={26} />
                                    </div>
                                    <h4 className="font-heading text-lg font-bold">You’re Subscribed!</h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-300">
                                        Thank you, {subFirstName || 'Reader'}. Our next institutional briefing will arrive in your inbox.
                                    </p>
                                </div>
                            ) : (
                                <form onSubmit={handleSubscribeSubmit} className="p-7 space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                                First Name *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={subFirstName}
                                                onChange={(e) => setSubFirstName(e.target.value)}
                                                placeholder="John"
                                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#102A4C] dark:focus:border-bloom-primary"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                                Last Name *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={subLastName}
                                                onChange={(e) => setSubLastName(e.target.value)}
                                                placeholder="Doe"
                                                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#102A4C] dark:focus:border-bloom-primary"
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                            Email Address *
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            value={subscribeEmail}
                                            onChange={(e) => setSubscribeEmail(e.target.value)}
                                            placeholder="name@company.com"
                                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#102A4C] dark:focus:border-bloom-primary"
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={submittingSub}
                                        className="w-full py-3 rounded-xl bg-gradient-to-r from-[#102A4C] to-bloom-primary hover:opacity-95 text-white text-xs font-bold uppercase tracking-wider shadow-lg shadow-bloom-primary/20 transition-all disabled:opacity-60"
                                    >
                                        {submittingSub ? 'Subscribing...' : 'Subscribe Now'}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
};

export default BlogDetail;
