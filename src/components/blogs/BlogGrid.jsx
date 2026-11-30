import { useState, useEffect, useRef } from 'react';
import { ArrowRight, Calendar, User, ChevronLeft, ChevronRight, Heart, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { blogsData } from '../../data/blogs';
import defaultCover from '../../assets/cover.webp';
import { generateSlug } from '../../utils/slug';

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

const BlogGrid = ({ selectedCategory = "All", searchQuery = "" }) => {
    const [currentPage, setCurrentPage] = useState(1);
    const [blogs, setBlogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const gridTopRef = useRef(null);

    useEffect(() => {
        setCurrentPage(1);
    }, [selectedCategory, searchQuery]);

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
                    const q = query(collection(db, "blogs"), orderBy("createdAt", "desc"));
                    const querySnapshot = await getDocs(q);
                    firestoreBlogs = querySnapshot.docs.map(doc => ({
                        id: doc.id,
                        ...doc.data(),
                        isDynamic: true
                    }));
                } catch (orderErr) {
                    console.warn("Ordered fetch failed, falling back to simple fetch:", orderErr.message);
                    try {
                        const querySnapshot = await getDocs(collection(db, "blogs"));
                        firestoreBlogs = querySnapshot.docs.map(doc => ({
                            id: doc.id,
                            ...doc.data(),
                            isDynamic: true
                        }));
                    } catch (fetchErr) {
                        console.error("Critical fetch error:", fetchErr);
                    }
                }

                let finalBlogs = [];
                if (firestoreBlogs.length > 0) {
                    finalBlogs = firestoreBlogs;
                } else {
                    finalBlogs = blogsData;
                }

                setBlogs(finalBlogs);
            } catch (err) {
                console.error("Error fetching blogs:", err);
                setBlogs(blogsData);
            } finally {
                setLoading(false);
            }
        };

        fetchBlogs();
    }, []);

    const filteredPosts = blogs.filter(post => {
        const matchesCategory = selectedCategory === "All" || post.category === selectedCategory;
        const matchesSearch = searchQuery === "" ||
            post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            post.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    const totalPages = Math.max(1, Math.ceil(filteredPosts.length / POSTS_PER_PAGE));
    const safePage = Math.min(currentPage, totalPages);
    const startIdx = (safePage - 1) * POSTS_PER_PAGE;
    const visiblePosts = filteredPosts.slice(startIdx, startIdx + POSTS_PER_PAGE);

    const handlePageChange = (page) => {
        if (page < 1 || page > totalPages || page === safePage) return;
        setCurrentPage(page);
        if (gridTopRef.current) {
            const y = gridTopRef.current.getBoundingClientRect().top + window.scrollY - 120;
            window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
    };

    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <div className="w-10 h-10 border-4 border-bloom-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <>
            <div ref={gridTopRef} className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                {visiblePosts.length > 0 ? (
                    visiblePosts.map((post) => {
                        const detailLink = `/blogs/${post.slug || generateSlug(post.title) || post.id}`;
                        const isLinkedIn = !!post.linkedInUrl;

                        return (
                            <div key={post.id} className="group bg-white dark:bg-white/5 backdrop-blur-md rounded-2xl overflow-hidden border border-slate-200/90 dark:border-white/10 hover:border-bloom-primary/50 transition-all duration-300 hover:-translate-y-2 h-full flex flex-col shadow-sm hover:shadow-xl">
                                {/* Improved Clickable Image Hook */}
                                <div className="h-56 overflow-hidden relative shrink-0">
                                    {isLinkedIn ? (
                                        <a href={post.linkedInUrl} target="_blank" rel="noopener noreferrer" className="block w-full h-full">
                                            <img
                                                src={resolveBlogImage(post.image)}
                                                alt={post.title}
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = defaultCover;
                                                }}
                                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                            />
                                        </a>
                                    ) : (
                                        <Link to={detailLink} className="block w-full h-full">
                                            <img
                                                src={resolveBlogImage(post.image)}
                                                alt={post.title}
                                                onError={(e) => {
                                                    e.currentTarget.onerror = null;
                                                    e.currentTarget.src = defaultCover;
                                                }}
                                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                            />
                                        </Link>
                                    )}
                                    <div className="absolute inset-0 bg-slate-900/10 dark:bg-bloom-dark/20 mix-blend-multiply transition-opacity group-hover:opacity-0 pointer-events-none"></div>
                                    <div className="absolute top-4 left-4 bg-white/90 dark:bg-bloom-dark/80 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-bloom-primary border border-slate-200 dark:border-white/10 shadow-sm">
                                        {post.category}
                                    </div>
                                </div>

                                <div className="p-8 flex flex-col flex-1">
                                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-bloom-text-muted mb-4 flex-wrap">
                                        <div className="flex items-center gap-1">
                                            <Calendar size={14} /> {post.date}
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <User size={14} /> {post.author}
                                        </div>
                                        {(post.likesCount > 0 || post.commentsCount > 0) && (
                                            <div className="flex items-center gap-2 ml-auto">
                                                {post.likesCount > 0 && (
                                                    <span className="flex items-center gap-1 text-red-500/80">
                                                        <Heart size={12} className="fill-red-500/80" />
                                                        {post.likesCount}
                                                    </span>
                                                )}
                                                {post.commentsCount > 0 && (
                                                    <span className="flex items-center gap-1 text-bloom-blue">
                                                        <MessageCircle size={12} />
                                                        {post.commentsCount}
                                                    </span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Clickable Title */}
                                    {isLinkedIn ? (
                                        <a
                                            href={post.linkedInUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xl font-bold text-slate-900 dark:text-white mb-3 line-clamp-2 group-hover:text-bloom-blue transition-colors cursor-pointer leading-tight block"
                                        >
                                            {post.title}
                                        </a>
                                    ) : (
                                        <Link
                                            to={detailLink}
                                            className="text-xl font-bold text-slate-900 dark:text-white mb-3 line-clamp-2 group-hover:text-bloom-blue transition-colors cursor-pointer leading-tight block"
                                        >
                                            {post.title}
                                        </Link>
                                    )}

                                    <p className="text-slate-600 dark:text-bloom-text-muted mb-6 line-clamp-3 text-sm leading-relaxed">
                                        {post.excerpt}
                                    </p>

                                    <div className="mt-auto">
                                        {isLinkedIn ? (
                                            <a href={post.linkedInUrl} target="_blank" rel="noopener noreferrer" className="text-bloom-primary dark:text-bloom-secondary font-bold text-sm uppercase tracking-wider flex items-center gap-2 hover:text-bloom-blue dark:hover:text-white transition-colors">
                                                Explore <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                                            </a>
                                        ) : (
                                            <Link to={detailLink} className="text-bloom-primary dark:text-bloom-secondary font-bold text-sm uppercase tracking-wider flex items-center gap-2 hover:text-bloom-blue dark:hover:text-white transition-colors">
                                                Read More <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="col-span-full text-center py-20">
                        <p className="text-slate-500 dark:text-bloom-text-muted text-lg">No blog posts found matching your criteria.</p>
                    </div>
                )}
            </div>

            {/* Numbered Pagination */}
            {totalPages > 1 && (
                <nav aria-label="Blog pagination" className="flex items-center justify-center gap-1.5 sm:gap-2 mt-14 flex-wrap">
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
        </>
    );
};

export default BlogGrid;
