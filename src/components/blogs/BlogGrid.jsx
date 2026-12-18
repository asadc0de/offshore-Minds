import { useState, useEffect, useMemo, useRef } from 'react';
import {
    ArrowRight,
    Calendar,
    User,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    ChevronUp,
    Heart,
    MessageCircle,
    SlidersHorizontal,
    X,
    Check,
    Mail,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { blogsData } from '../../data/blogs';
import defaultCover from '../../assets/cover.webp';
import { generateSlug } from '../../utils/slug';
import { getCachedCategories, getCategories } from '../../utils/categoryStorage';

const POSTS_PER_PAGE = 6;

const getPageNumbers = (current, total) => {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = [1];
    if (current > 3) pages.push('...');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) {
        pages.push(i);
    }
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
};

const resolveBlogImage = (img) => {
    if (!img || typeof img !== 'string') return defaultCover;
    const trimmed = img.trim();
    if (!trimmed || trimmed === 'undefined' || trimmed === 'null' || trimmed.includes('/src/assets/cover')) {
        return defaultCover;
    }
    return trimmed;
};

const getPostTimestamp = (post) => {
    if (post?.createdAt?.seconds) return post.createdAt.seconds * 1000;
    if (post?.createdAt instanceof Date) return post.createdAt.getTime();
    if (post?.date) {
        const parsed = Date.parse(post.date);
        if (!Number.isNaN(parsed)) return parsed;
    }
    return Number(post?.id) || 0;
};

const FilterGroup = ({ title, defaultOpen = true, children }) => {
    const [open, setOpen] = useState(defaultOpen);
    return (
        <div className="border-b border-slate-200 dark:border-white/10 py-4 last:border-b-0">
            <button
                type="button"
                onClick={() => setOpen((prev) => !prev)}
                className="w-full flex items-center justify-between text-left text-xs font-bold uppercase tracking-[0.12em] text-slate-800 dark:text-slate-200 hover:text-bloom-primary dark:hover:text-bloom-secondary transition-colors"
            >
                <span>{title}</span>
                {open ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            {open && <div className="mt-3 space-y-2">{children}</div>}
        </div>
    );
};

const FilterCheckbox = ({ label, count, checked, onChange }) => (
    <label className="flex items-center justify-between gap-2.5 cursor-pointer group py-0.5 select-none">
        <span className="flex items-center gap-2.5 min-w-0">
            <input
                type="checkbox"
                checked={checked}
                onChange={onChange}
                className="sr-only"
            />
            <span
                className={`w-4 h-4 rounded flex items-center justify-center border transition-all shrink-0 ${
                    checked
                        ? 'bg-bloom-primary border-bloom-primary text-white'
                        : 'bg-white dark:bg-white/5 border-slate-300 dark:border-white/25 group-hover:border-bloom-primary'
                }`}
            >
                {checked && <Check size={11} strokeWidth={3} />}
            </span>
            <span
                className={`text-xs sm:text-[13px] truncate transition-colors ${
                    checked
                        ? 'font-semibold text-bloom-primary dark:text-white'
                        : 'text-slate-600 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white'
                }`}
            >
                {label}
            </span>
        </span>
        {typeof count === 'number' && (
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 shrink-0">
                {count}
            </span>
        )}
    </label>
);

const BlogCard = ({ post }) => {
    const detailLink = `/blogs/${post.slug || generateSlug(post.title) || post.id}`;
    const isLinkedIn = !!post.linkedInUrl;

    const imageElement = (
        <img
            src={resolveBlogImage(post.image)}
            alt={post.title}
            onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = defaultCover;
            }}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
    );

    return (
        <article className="group bg-white dark:bg-white/5 backdrop-blur-md rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 border-t-2 border-t-bloom-primary hover:border-bloom-primary/50 transition-all duration-300 hover:-translate-y-1.5 h-full flex flex-col shadow-sm hover:shadow-xl">
            {/* Site-Matched Top Meta Strip */}
            <div className="bg-slate-50/90 dark:bg-white/[0.04] border-b border-slate-200/80 dark:border-white/10 px-5 py-2.5 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.1em]">
                <span className="truncate text-bloom-primary dark:text-bloom-secondary">{post.category || 'Insights'}</span>
                <span className="shrink-0 text-slate-500 dark:text-bloom-text-muted flex items-center gap-1 font-medium">
                    <Calendar size={11} className="text-bloom-blue" />
                    {post.date}
                </span>
            </div>

            {/* Cover Image */}
            <div className="h-52 overflow-hidden relative shrink-0 bg-slate-100 dark:bg-white/5">
                {isLinkedIn ? (
                    <a href={post.linkedInUrl} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                        {imageElement}
                    </a>
                ) : (
                    <Link to={detailLink} className="block w-full h-full">
                        {imageElement}
                    </Link>
                )}
            </div>

            {/* Card Body */}
            <div className="p-6 flex flex-col flex-1">
                {isLinkedIn ? (
                    <a
                        href={post.linkedInUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-lg font-bold text-slate-900 dark:text-white mb-2.5 line-clamp-2 group-hover:text-bloom-primary dark:group-hover:text-bloom-secondary transition-colors leading-snug block"
                    >
                        {post.title}
                    </a>
                ) : (
                    <Link
                        to={detailLink}
                        className="text-lg font-bold text-slate-900 dark:text-white mb-2.5 line-clamp-2 group-hover:text-bloom-primary dark:group-hover:text-bloom-secondary transition-colors leading-snug block"
                    >
                        {post.title}
                    </Link>
                )}

                <p className="text-slate-600 dark:text-bloom-text-muted mb-5 line-clamp-3 text-sm leading-relaxed">
                    {post.excerpt}
                </p>

                <div className="mt-auto pt-4 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-bloom-text-muted min-w-0">
                        <span className="flex items-center gap-1 truncate">
                            <User size={13} className="shrink-0" />
                            <span className="truncate">{post.author || 'Offshore Minds'}</span>
                        </span>
                        {(post.likesCount > 0 || post.commentsCount > 0) && (
                            <span className="flex items-center gap-2 shrink-0">
                                {post.likesCount > 0 && (
                                    <span className="flex items-center gap-1 text-rose-500">
                                        <Heart size={12} className="fill-rose-500" />
                                        {post.likesCount}
                                    </span>
                                )}
                                {post.commentsCount > 0 && (
                                    <span className="flex items-center gap-1 text-bloom-blue">
                                        <MessageCircle size={12} />
                                        {post.commentsCount}
                                    </span>
                                )}
                            </span>
                        )}
                    </div>

                    {isLinkedIn ? (
                        <a
                            href={post.linkedInUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-bloom-primary dark:text-bloom-secondary hover:text-bloom-blue dark:hover:text-white transition-colors shrink-0"
                        >
                            Explore <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                        </a>
                    ) : (
                        <Link
                            to={detailLink}
                            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-bloom-primary dark:text-bloom-secondary hover:text-bloom-blue dark:hover:text-white transition-colors shrink-0"
                        >
                            View <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                        </Link>
                    )}
                </div>
            </div>
        </article>
    );
};

const NewsletterBanner = () => {
    const [email, setEmail] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [subscribed, setSubscribed] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const handleSubscribe = async (e) => {
        e.preventDefault();
        const trimmed = email.trim().toLowerCase();
        if (!trimmed || !trimmed.includes('@')) {
            setErrorMsg('Please enter a valid work email.');
            return;
        }
        setErrorMsg('');
        setSubmitting(true);
        try {
            const firestorePromise = import.meta.env.VITE_FIREBASE_API_KEY
                ? (async () => {
                      const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
                      const { db } = await import('../../firebase');
                      await addDoc(collection(db, 'newsletterSubscribers'), {
                          email: trimmed,
                          sourceBlog: 'Main Blogs Listing',
                          createdAt: serverTimestamp(),
                      });
                  })()
                : Promise.resolve();

            const notifyPromise = (async () => {
                const { sendNewsletterNotification } = await import('../../utils/newsletterNotification');
                await sendNewsletterNotification({
                    email: trimmed,
                    sourceBlog: 'Main Blogs Listing',
                });
            })();

            await Promise.allSettled([firestorePromise, notifyPromise]);
        } catch (err) {
            console.warn('Newsletter subscribe fallback:', err?.message);
        } finally {
            setSubmitting(false);
            setSubscribed(true);
            setEmail('');
        }
    };

    return (
        <div className="my-8 rounded-2xl bg-gradient-to-r from-bloom-primary/5 via-white to-bloom-blue/5 dark:from-bloom-primary/15 dark:via-white/[0.04] dark:to-bloom-blue/15 border border-bloom-primary/20 dark:border-white/10 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-lg">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-bloom-primary dark:text-bloom-secondary mb-1.5">
                        <Mail size={14} />
                        Weekly CRE Briefing
                    </div>
                    <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                        Stay in the know.
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-bloom-text-muted mt-1">
                        Get our latest commercial real estate research, financial modeling guides, and AI underwriting insights delivered straight to your inbox.
                    </p>
                </div>

                {subscribed ? (
                    <div className="inline-flex items-center gap-2.5 px-5 py-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/30 text-emerald-700 dark:text-emerald-200 text-sm font-semibold">
                        <Check size={17} />
                        You&apos;re subscribed! Thanks for joining Offshore Minds Insights.
                    </div>
                ) : (
                    <form onSubmit={handleSubscribe} className="w-full lg:w-auto lg:min-w-[400px]">
                        <div className="flex flex-col sm:flex-row gap-2.5">
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Email address"
                                aria-label="Email address for newsletter"
                                className="flex-1 px-4 py-3 rounded-xl bg-white dark:bg-white/5 border border-slate-300 dark:border-white/15 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-bloom-primary transition-colors"
                            />
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-6 py-3 rounded-xl bg-bloom-primary hover:bg-bloom-secondary text-white text-xs font-bold uppercase tracking-[0.14em] transition-all disabled:opacity-60 shrink-0 shadow-md shadow-bloom-primary/25"
                            >
                                {submitting ? 'Subscribing...' : 'Subscribe'}
                            </button>
                        </div>
                        {errorMsg && (
                            <p className="text-xs text-rose-500 mt-1.5">{errorMsg}</p>
                        )}
                    </form>
                )}
            </div>
        </div>
    );
};

const BlogGrid = ({ searchQuery = '', onClearSearch }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const [blogs, setBlogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [sortBy, setSortBy] = useState('recent');
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [selectedTopics, setSelectedTopics] = useState([]);
    const [selectedAuthors, setSelectedAuthors] = useState([]);
    const [showAllTopics, setShowAllTopics] = useState(false);
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
    const [categoryList, setCategoryList] = useState(() => getCachedCategories().blogCategories || []);
    const gridTopRef = useRef(null);

    useEffect(() => {
        let active = true;
        getCategories().then((res) => {
            if (active && res?.blogCategories) {
                setCategoryList(res.blogCategories);
            }
        });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchQuery, sortBy, selectedCategories, selectedTopics, selectedAuthors]);

    useEffect(() => {
        const fetchBlogs = async () => {
            try {
                if (!import.meta.env.VITE_FIREBASE_API_KEY) {
                    setBlogs(blogsData);
                    setLoading(false);
                    return;
                }

                const { collection, getDocs, query, orderBy } = await import('firebase/firestore');
                const { db } = await import('../../firebase');

                let firestoreBlogs = [];
                try {
                    const q = query(collection(db, 'blogs'), orderBy('createdAt', 'desc'));
                    const querySnapshot = await getDocs(q);
                    firestoreBlogs = querySnapshot.docs.map((doc) => ({
                        id: doc.id,
                        ...doc.data(),
                        isDynamic: true,
                    }));
                } catch (orderErr) {
                    console.warn('Ordered fetch failed, falling back to simple fetch:', orderErr.message);
                    try {
                        const querySnapshot = await getDocs(collection(db, 'blogs'));
                        firestoreBlogs = querySnapshot.docs.map((doc) => ({
                            id: doc.id,
                            ...doc.data(),
                            isDynamic: true,
                        }));
                    } catch (fetchErr) {
                        console.error('Critical fetch error:', fetchErr);
                    }
                }

                setBlogs(firestoreBlogs.length > 0 ? firestoreBlogs : blogsData);
            } catch (err) {
                console.error('Error fetching blogs:', err);
                setBlogs(blogsData);
            } finally {
                setLoading(false);
            }
        };

        fetchBlogs();
    }, []);

    // Derive facet counts dynamically from loaded blogs
    const facets = useMemo(() => {
        const catCounts = new Map();
        const topicCounts = new Map();
        const authorCounts = new Map();

        blogs.forEach((post) => {
            if (post.category) {
                catCounts.set(post.category, (catCounts.get(post.category) || 0) + 1);
            }
            if (Array.isArray(post.keywords)) {
                post.keywords.forEach((kw) => {
                    const clean = String(kw || '').trim();
                    if (clean) {
                        topicCounts.set(clean, (topicCounts.get(clean) || 0) + 1);
                    }
                });
            }
            if (post.author) {
                const cleanAuthor = String(post.author).trim();
                if (cleanAuthor) {
                    authorCounts.set(cleanAuthor, (authorCounts.get(cleanAuthor) || 0) + 1);
                }
            }
        });

        // Merge known categoryList with any extra categories present in posts
        const allCategories = Array.from(new Set([...categoryList, ...catCounts.keys()]));
        const categories = allCategories
            .map((name) => ({ name, count: catCounts.get(name) || 0 }))
            .filter((item) => item.count > 0 || categoryList.includes(item.name));

        const topics = Array.from(topicCounts.entries())
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

        const authors = Array.from(authorCounts.entries())
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

        return { categories, topics, authors };
    }, [blogs, categoryList]);

    const toggleItem = (setter, value) => {
        setter((prev) =>
            prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
        );
    };

    const clearAllFilters = () => {
        setSelectedCategories([]);
        setSelectedTopics([]);
        setSelectedAuthors([]);
        if (onClearSearch) onClearSearch();
    };

    const filteredAndSortedPosts = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();

        const filtered = blogs.filter((post) => {
            const matchesCategory =
                selectedCategories.length === 0 || selectedCategories.includes(post.category);

            const postKeywords = Array.isArray(post.keywords)
                ? post.keywords.map((k) => String(k).toLowerCase())
                : [];
            const matchesTopic =
                selectedTopics.length === 0 ||
                selectedTopics.some((t) => postKeywords.includes(t.toLowerCase()));

            const matchesAuthor =
                selectedAuthors.length === 0 || selectedAuthors.includes(post.author);

            const matchesSearch =
                !q ||
                (post.title && post.title.toLowerCase().includes(q)) ||
                (post.excerpt && post.excerpt.toLowerCase().includes(q)) ||
                (post.category && post.category.toLowerCase().includes(q)) ||
                (post.author && post.author.toLowerCase().includes(q)) ||
                postKeywords.some((k) => k.includes(q));

            return matchesCategory && matchesTopic && matchesAuthor && matchesSearch;
        });

        const sorted = [...filtered];
        if (sortBy === 'recent') {
            sorted.sort((a, b) => getPostTimestamp(b) - getPostTimestamp(a));
        } else if (sortBy === 'oldest') {
            sorted.sort((a, b) => getPostTimestamp(a) - getPostTimestamp(b));
        } else if (sortBy === 'popular') {
            sorted.sort(
                (a, b) =>
                    (b.likesCount || 0) +
                    (b.commentsCount || 0) -
                    ((a.likesCount || 0) + (a.commentsCount || 0))
            );
        } else if (sortBy === 'az') {
            sorted.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
        }
        return sorted;
    }, [blogs, searchQuery, selectedCategories, selectedTopics, selectedAuthors, sortBy]);

    const totalPages = Math.max(1, Math.ceil(filteredAndSortedPosts.length / POSTS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);
    const startIdx = (safePage - 1) * POSTS_PER_PAGE;
    const visiblePosts = filteredAndSortedPosts.slice(startIdx, startIdx + POSTS_PER_PAGE);

    const activeFilterCount =
        selectedCategories.length +
        selectedTopics.length +
        selectedAuthors.length +
        (searchQuery.trim() ? 1 : 0);

    const handlePageChange = (page) => {
        if (page < 1 || page > totalPages || page === safePage) return;
        setCurrentPage(page);
        if (gridTopRef.current) {
            const y = gridTopRef.current.getBoundingClientRect().top + window.scrollY - 110;
            window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-24">
                <div className="w-10 h-10 border-4 border-bloom-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    const visibleTopics = showAllTopics ? facets.topics : facets.topics.slice(0, 8);
    const firstBatch = visiblePosts.slice(0, 2);
    const secondBatch = visiblePosts.slice(2);

    const sidebarContent = (
        <div className="bg-white dark:bg-white/5 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-white/10 p-5 shadow-sm">
            {/* Sort By */}
            <div className="pb-4 border-b border-slate-200 dark:border-white/10">
                <label
                    htmlFor="blog-sort-select"
                    className="block text-xs font-bold uppercase tracking-[0.12em] text-slate-800 dark:text-slate-200 mb-2.5"
                >
                    Sort By
                </label>
                <div className="relative">
                    <select
                        id="blog-sort-select"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="w-full appearance-none rounded-xl border border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 pr-9 text-sm font-medium text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary transition-colors cursor-pointer"
                    >
                        <option value="recent" className="dark:bg-[#161331]">Most Recent</option>
                        <option value="oldest" className="dark:bg-[#161331]">Oldest First</option>
                        <option value="popular" className="dark:bg-[#161331]">Most Popular</option>
                        <option value="az" className="dark:bg-[#161331]">Title (A–Z)</option>
                    </select>
                    <ChevronDown
                        size={15}
                        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                    />
                </div>
            </div>

            {/* Categories / Research */}
            {facets.categories.length > 0 && (
                <FilterGroup title="Research & Categories" defaultOpen>
                    {facets.categories.map((cat) => (
                        <FilterCheckbox
                            key={cat.name}
                            label={cat.name}
                            count={cat.count}
                            checked={selectedCategories.includes(cat.name)}
                            onChange={() => toggleItem(setSelectedCategories, cat.name)}
                        />
                    ))}
                </FilterGroup>
            )}

            {/* Topics / Keywords */}
            {facets.topics.length > 0 && (
                <FilterGroup title="Topics" defaultOpen>
                    {visibleTopics.map((topic) => (
                        <FilterCheckbox
                            key={topic.name}
                            label={topic.name}
                            count={topic.count}
                            checked={selectedTopics.includes(topic.name)}
                            onChange={() => toggleItem(setSelectedTopics, topic.name)}
                        />
                    ))}
                    {facets.topics.length > 8 && (
                        <button
                            type="button"
                            onClick={() => setShowAllTopics((prev) => !prev)}
                            className="mt-2 text-xs font-semibold text-bloom-primary dark:text-bloom-secondary hover:underline"
                        >
                            {showAllTopics
                                ? 'Show fewer topics'
                                : `+ Show ${facets.topics.length - 8} more topics`}
                        </button>
                    )}
                </FilterGroup>
            )}

            {/* Authors */}
            {facets.authors.length > 0 && (
                <FilterGroup title="Contributors" defaultOpen={false}>
                    {facets.authors.map((author) => (
                        <FilterCheckbox
                            key={author.name}
                            label={author.name}
                            count={author.count}
                            checked={selectedAuthors.includes(author.name)}
                            onChange={() => toggleItem(setSelectedAuthors, author.name)}
                        />
                    ))}
                </FilterGroup>
            )}

            {activeFilterCount > 0 && (
                <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-4 w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                >
                    Clear All Filters ({activeFilterCount})
                </button>
            )}
        </div>
    );

    return (
        <div ref={gridTopRef} className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Mobile Filter Toggle */}
            <div className="lg:hidden col-span-full">
                <button
                    type="button"
                    onClick={() => setMobileFiltersOpen((prev) => !prev)}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm font-bold text-slate-800 dark:text-white shadow-sm"
                >
                    <span className="flex items-center gap-2">
                        <SlidersHorizontal size={16} className="text-bloom-primary dark:text-bloom-secondary" />
                        Filters &amp; Sort
                        {activeFilterCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] bg-bloom-primary text-white">
                                {activeFilterCount}
                            </span>
                        )}
                    </span>
                    <ChevronDown
                        size={16}
                        className={`transition-transform ${mobileFiltersOpen ? 'rotate-180' : ''}`}
                    />
                </button>
                {mobileFiltersOpen && <div className="mt-3">{sidebarContent}</div>}
            </div>

            {/* Desktop Sticky Sidebar */}
            <aside className="hidden lg:block lg:col-span-3 sticky top-24">
                {sidebarContent}
            </aside>

            {/* Main Content Column */}
            <div className="lg:col-span-9 min-w-0">
                {/* Active Filter Chips + Results Count */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-6 border-b border-slate-200 dark:border-white/10">
                    <div className="flex flex-wrap items-center gap-2 min-h-[28px]">
                        {searchQuery.trim() && (
                            <button
                                type="button"
                                onClick={onClearSearch}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-bloom-primary transition-colors"
                            >
                                Search: &ldquo;{searchQuery.trim()}&rdquo; <X size={12} />
                            </button>
                        )}
                        {selectedCategories.map((cat) => (
                            <button
                                key={`chip-cat-${cat}`}
                                type="button"
                                onClick={() => toggleItem(setSelectedCategories, cat)}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-bloom-primary transition-colors"
                            >
                                {cat} <X size={12} />
                            </button>
                        ))}
                        {selectedTopics.map((topic) => (
                            <button
                                key={`chip-top-${topic}`}
                                type="button"
                                onClick={() => toggleItem(setSelectedTopics, topic)}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-bloom-primary transition-colors"
                            >
                                #{topic} <X size={12} />
                            </button>
                        ))}
                        {selectedAuthors.map((author) => (
                            <button
                                key={`chip-auth-${author}`}
                                type="button"
                                onClick={() => toggleItem(setSelectedAuthors, author)}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-white/5 border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-bloom-primary transition-colors"
                            >
                                {author} <X size={12} />
                            </button>
                        ))}
                        {activeFilterCount === 0 && (
                            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                                All Insights
                            </span>
                        )}
                    </div>

                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 ml-auto">
                        {filteredAndSortedPosts.length}{' '}
                        {filteredAndSortedPosts.length === 1 ? 'result' : 'results'}
                    </span>
                </div>

                {/* Cards Grid (2 cards per row) + Inline Newsletter */}
                {visiblePosts.length > 0 ? (
                    <>
                        <div className="grid sm:grid-cols-2 gap-6">
                            {firstBatch.map((post) => (
                                <BlogCard key={post.id} post={post} />
                            ))}
                        </div>

                        {/* Inline Newsletter Section (Reference-inspired "Stay in the know.") */}
                        <NewsletterBanner />

                        {secondBatch.length > 0 && (
                            <div className="grid sm:grid-cols-2 gap-6">
                                {secondBatch.map((post) => (
                                    <BlogCard key={post.id} post={post} />
                                ))}
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        <div className="rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-center py-16 px-6">
                            <p className="text-slate-600 dark:text-slate-300 text-base font-medium mb-4">
                                No insights found matching your selected filters.
                            </p>
                            {activeFilterCount > 0 && (
                                <button
                                    type="button"
                                    onClick={clearAllFilters}
                                    className="px-5 py-2.5 rounded-xl bg-bloom-primary text-white text-xs font-bold uppercase tracking-wider hover:bg-bloom-secondary transition-colors"
                                >
                                    Reset All Filters
                                </button>
                            )}
                        </div>
                        <NewsletterBanner />
                    </>
                )}

                {/* Numbered Pagination */}
                {totalPages > 1 && (
                    <nav aria-label="Blog pagination" className="flex items-center justify-center gap-1.5 sm:gap-2 mt-12 flex-wrap">
                        <button
                            type="button"
                            onClick={() => handlePageChange(safePage - 1)}
                            disabled={safePage === 1}
                            aria-label="Previous page"
                            className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-gray-300 hover:border-bloom-primary/50 hover:text-bloom-primary disabled:opacity-35 disabled:pointer-events-none transition-all"
                        >
                            <ChevronLeft size={18} />
                        </button>

                        {getPageNumbers(safePage, totalPages).map((item, idx) =>
                            item === '...' ? (
                                <span
                                    key={`ellipsis-${idx}`}
                                    className="w-8 h-10 flex items-center justify-center text-slate-400 dark:text-gray-500 font-semibold select-none"
                                >
                                    ...
                                </span>
                            ) : (
                                <button
                                    key={item}
                                    type="button"
                                    onClick={() => handlePageChange(item)}
                                    aria-current={safePage === item ? 'page' : undefined}
                                    className={`min-w-[40px] h-10 px-3 rounded-xl font-bold text-sm border transition-all ${
                                        safePage === item
                                            ? 'bg-bloom-primary text-white border-bloom-primary shadow-md shadow-bloom-primary/25'
                                            : 'bg-white dark:bg-white/5 text-slate-700 dark:text-gray-300 border-slate-200 dark:border-white/10 hover:border-bloom-primary/50 hover:text-bloom-primary'
                                    }`}
                                >
                                    {item}
                                </button>
                            )
                        )}

                        <button
                            type="button"
                            onClick={() => handlePageChange(safePage + 1)}
                            disabled={safePage === totalPages}
                            aria-label="Next page"
                            className="w-10 h-10 rounded-xl flex items-center justify-center border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 text-slate-600 dark:text-gray-300 hover:border-bloom-primary/50 hover:text-bloom-primary disabled:opacity-35 disabled:pointer-events-none transition-all"
                        >
                            <ChevronRight size={18} />
                        </button>
                    </nav>
                )}
            </div>
        </div>
    );
};

export default BlogGrid;
