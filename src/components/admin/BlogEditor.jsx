import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { generateSlug } from '../../utils/slug';
import { db, auth } from '../../firebase';
import { collection, addDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ArrowLeft, Upload, Save, X, BarChart2, Trash2, Edit2, Image as ImageIcon, Video, Film } from 'lucide-react';
import { getCachedCategories, getCategories } from '../../utils/categoryStorage';
import defaultCover from '../../assets/cover.webp';
import ReactQuill, { Quill } from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import ChartModal from './ChartModal';
import MediaLibraryModal from './MediaLibraryModal';
import BlogRenderer from '../blog/BlogRenderer';

// Register Custom Chart Blot to prevent Quill from stripping attributes
const BlockEmbed = Quill.import('blots/block/embed');
class ChartBlot extends BlockEmbed {
    static create(value) {
        let node = super.create();
        node.setAttribute('class', 'custom-chart-placeholder relative group my-8');
        node.setAttribute('data-chart', value.dataChart || value);
        node.setAttribute('contenteditable', 'false');

        const title = value.title || 'Untitled';

        // Use innerHTML to add the controls overlay with new CSS classes
        node.innerHTML = `
            <div class="pointer-events-none p-8 font-bold text-bloom-text-muted text-center border-2 border-dashed border-white/10 rounded-2xl">[Interactive Chart: ${title}]</div>
            <div class="absolute inset-0 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 rounded-2xl pointer-events-auto">
                <button type="button" class="edit-chart-btn media-control-btn edit-media-btn px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xl bg-bloom-primary text-bloom-dark">Edit Chart</button>
                <button type="button" class="delete-chart-btn media-control-btn delete-media-btn px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xl bg-red-500 text-white">Delete Chart</button>
            </div>
        `;

        return node;
    }

    static value(node) {
        return {
            dataChart: node.getAttribute('data-chart'),
            title: node.querySelector('div')?.innerText.replace('[Interactive Chart: ', '').replace(']', '') || 'Untitled'
        };
    }
}
ChartBlot.blotName = 'chart';
ChartBlot.tagName = 'div';
ChartBlot.className = 'custom-chart-placeholder';
Quill.register(ChartBlot);

const encodeEmbedData = (obj) => btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
const decodeEmbedData = (str) => JSON.parse(decodeURIComponent(escape(atob(str))));

const createMediaEmbedBlot = (blotName, className, dataAttr, badgeLabel) => {
    class CustomMediaBlot extends BlockEmbed {
        static create(value) {
            const node = super.create();
            const payload = typeof value === 'string' ? value : value.encoded;
            let parsed = {};
            try {
                parsed = typeof value === 'object' && value.data ? value.data : decodeEmbedData(payload);
            } catch {
                parsed = {};
            }

            node.setAttribute('class', `${className} relative group my-6 rounded-2xl overflow-hidden border border-white/15 bg-black/30`);
            node.setAttribute(dataAttr, payload);
            node.setAttribute('contenteditable', 'false');

            const isVideo = blotName === 'mediaVideo';
            const label = isVideo
                ? `${(parsed.provider || 'video').toUpperCase()} — ${parsed.title || parsed.originalUrl || 'External Video'}`
                : `${badgeLabel}: ${parsed.alt || parsed.caption || 'Media'}`;

            const previewHtml = isVideo
                ? `<div class="p-6 text-center pointer-events-none">
                     <div class="text-xs font-bold uppercase tracking-wider text-bloom-primary mb-1">${badgeLabel}</div>
                     <div class="text-sm font-semibold text-white truncate">${label}</div>
                   </div>`
                : `<div class="pointer-events-none flex flex-col items-center p-3">
                     <img src="${parsed.url || ''}" alt="${parsed.alt || ''}" class="max-h-56 w-auto rounded-xl object-contain" />
                     <span class="mt-2 text-xs text-gray-300 font-medium">${label}</span>
                   </div>`;

            node.innerHTML = `
                ${previewHtml}
                <div class="absolute inset-0 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity bg-black/60 pointer-events-auto">
                    <button type="button" class="edit-media-block-btn px-4 py-2 rounded-xl text-xs font-bold bg-bloom-primary text-bloom-dark shadow-xl">Edit</button>
                    <button type="button" class="delete-media-block-btn px-4 py-2 rounded-xl text-xs font-bold bg-red-500 text-white shadow-xl">Delete</button>
                </div>
            `;
            return node;
        }

        static value(node) {
            const encoded = node.getAttribute(dataAttr);
            let data = {};
            try {
                data = decodeEmbedData(encoded);
            } catch {
                data = {};
            }
            return { encoded, data };
        }
    }
    CustomMediaBlot.blotName = blotName;
    CustomMediaBlot.tagName = 'div';
    CustomMediaBlot.className = className;
    return CustomMediaBlot;
};

const MediaImageBlot = createMediaEmbedBlot('mediaImage', 'custom-media-image-placeholder', 'data-media-image', 'IMAGE');
const MediaGifBlot = createMediaEmbedBlot('mediaGif', 'custom-media-gif-placeholder', 'data-media-gif', 'ANIMATED GIF');
const MediaVideoBlot = createMediaEmbedBlot('mediaVideo', 'custom-media-video-placeholder', 'data-media-video', 'EXTERNAL VIDEO');

Quill.register(MediaImageBlot);
Quill.register(MediaGifBlot);
Quill.register(MediaVideoBlot);

const BlogEditor = ({ existingBlog = null, onClose = null }) => {
    const navigate = useNavigate();
    const quillRef = useRef(null);
    const [loading, setLoading] = useState(false);
    const [editMode, setEditMode] = useState('write'); // 'write' or 'preview'
    const [isChartModalOpen, setIsChartModalOpen] = useState(false);
    const [editingChartInfo, setEditingChartInfo] = useState(null); // { node, data }
    const [extractedCharts, setExtractedCharts] = useState([]);
    const [mediaModal, setMediaModal] = useState({
        isOpen: false,
        initialTab: 'library',
        selectionMode: 'block',
        editingMedia: null,
        editingNode: null,
    });
    const [extractedMedia, setExtractedMedia] = useState([]);
    const [dynamicCategories, setDynamicCategories] = useState(() => getCachedCategories().blogCategories);

    useEffect(() => {
        let active = true;
        getCategories().then((res) => {
            if (active && res?.blogCategories) {
                setDynamicCategories(res.blogCategories);
            }
        });
        return () => { active = false; };
    }, []);

    const [formData, setFormData] = useState({
        title: '',
        excerpt: '',
        content: '', // In a real app this would be rich text
        category: 'Market Trends & Analytics',
        image: null, // File object
        imageUrl: '', // URL string
        author: existingBlog ? existingBlog.author : (auth.currentUser?.displayName || 'Admin'),
        keywords: existingBlog ? (existingBlog.keywords ? existingBlog.keywords.join(', ') : '') : '',
        linkedInUrl: existingBlog ? (existingBlog.linkedInUrl || '') : ''
    });

    // ... existing useEffect ...

    // ... existing imageHandler ...

    const chartHandler = useCallback(() => {
        setIsChartModalOpen(true);
    }, []);

    const handleInsertChart = (chartData) => {
        const quill = quillRef.current.getEditor();

        // Use Base64 to avoid quoting issues
        const encodedData = btoa(unescape(encodeURIComponent(JSON.stringify(chartData))));

        if (editingChartInfo) {
            // Replace existing chart node
            const { node } = editingChartInfo;
            const blot = Quill.find(node);
            const index = quill.getIndex(blot);

            quill.deleteText(index, 1);
            quill.insertEmbed(index, 'chart', {
                dataChart: encodedData,
                title: chartData.title || 'Untitled'
            });
            setEditingChartInfo(null);
        } else {
            // Insert new chart
            const range = quill.getSelection(true);
            quill.insertEmbed(range.index, 'chart', {
                dataChart: encodedData,
                title: chartData.title || 'Untitled'
            });
            quill.setSelection(range.index + 1);
        }
    };

    // Close Modal and Reset Editing Info
    const handleCloseChartModal = () => {
        setIsChartModalOpen(false);
        setEditingChartInfo(null);
    };

    const openMediaModal = useCallback((options = {}) => {
        setMediaModal({
            isOpen: true,
            initialTab: options.initialTab || 'library',
            selectionMode: options.selectionMode || 'block',
            editingMedia: options.editingMedia || null,
            editingNode: options.editingNode || null,
        });
    }, []);

    const closeMediaModal = () => {
        setMediaModal((prev) => ({
            ...prev,
            isOpen: false,
            editingMedia: null,
            editingNode: null,
        }));
    };

    const handleInsertMedia = ({ type, data }) => {
        if (mediaModal.selectionMode === 'url-only') {
            setFormData((prev) => ({
                ...prev,
                image: null,
                imageUrl: data.url,
            }));
            return;
        }

        const quill = quillRef.current?.getEditor();
        if (!quill) return;

        const blotName =
            type === 'gif'
                ? 'mediaGif'
                : type === 'video'
                ? 'mediaVideo'
                : 'mediaImage';
        const encoded = encodeEmbedData(data);

        if (mediaModal.editingNode) {
            const blot = Quill.find(mediaModal.editingNode);
            if (blot) {
                const index = quill.getIndex(blot);
                quill.deleteText(index, 1);
                quill.insertEmbed(index, blotName, { encoded, data });
                quill.setSelection(index + 1);
                toast.success('Media block updated');
                return;
            }
        }

        const range = quill.getSelection(true) || { index: quill.getLength(), length: 0 };
        quill.insertEmbed(range.index, blotName, { encoded, data });
        quill.setSelection(range.index + 1);
        toast.success(
            type === 'video'
                ? 'External video added to article'
                : type === 'gif'
                ? 'Animated GIF added to article'
                : 'Image added to article'
        );
    };

    // Universal Click Listener for Media (Charts and Images)
    useEffect(() => {
        if (quillRef.current && editMode === 'write') {
            const quill = quillRef.current.getEditor();
            const container = quill.root;

            const handleClick = (e) => {
                // 1. Handle Chart Controls
                const editBtn = e.target.closest('.edit-chart-btn');
                const deleteChartBtn = e.target.closest('.delete-chart-btn');

                if (editBtn || deleteChartBtn) {
                    const chartPlaceholder = e.target.closest('.custom-chart-placeholder');
                    if (chartPlaceholder) {
                        const rawData = chartPlaceholder.getAttribute('data-chart');
                        if (editBtn) {
                            try {
                                const chartData = JSON.parse(decodeURIComponent(escape(atob(rawData))));
                                setEditingChartInfo({ node: chartPlaceholder, data: chartData });
                                setIsChartModalOpen(true);
                            } catch (err) {
                                console.error("Failed to parse chart:", err);
                                toast.error("Could not edit chart data");
                            }
                        } else if (deleteChartBtn) {
                            if (window.confirm("Delete this chart?")) {
                                const blot = Quill.find(chartPlaceholder);
                                quill.deleteText(quill.getIndex(blot), 1);
                                toast.success("Chart deleted");
                            }
                        }
                        return; // Done
                    }
                }

                // 1.5 Handle Advanced Media Block Controls (Image, GIF, Video)
                const editMediaBtn = e.target.closest('.edit-media-block-btn');
                const deleteMediaBtn = e.target.closest('.delete-media-block-btn');

                if (editMediaBtn || deleteMediaBtn) {
                    const mediaPlaceholder = e.target.closest(
                        '.custom-media-image-placeholder, .custom-media-gif-placeholder, .custom-media-video-placeholder'
                    );
                    if (mediaPlaceholder) {
                        const isGif = mediaPlaceholder.classList.contains('custom-media-gif-placeholder');
                        const isVideo = mediaPlaceholder.classList.contains('custom-media-video-placeholder');
                        const type = isVideo ? 'video' : isGif ? 'gif' : 'image';
                        const attrName = isVideo
                            ? 'data-media-video'
                            : isGif
                            ? 'data-media-gif'
                            : 'data-media-image';

                        if (editMediaBtn) {
                            try {
                                const parsed = decodeEmbedData(mediaPlaceholder.getAttribute(attrName));
                                openMediaModal({
                                    initialTab: isVideo ? 'video' : 'library',
                                    selectionMode: 'block',
                                    editingMedia: { type, data: parsed },
                                    editingNode: mediaPlaceholder,
                                });
                            } catch (err) {
                                console.error('Failed to parse media block:', err);
                                toast.error('Could not edit media block');
                            }
                        } else if (deleteMediaBtn) {
                            if (window.confirm('Delete this media block?')) {
                                const blot = Quill.find(mediaPlaceholder);
                                quill.deleteText(quill.getIndex(blot), 1);
                                toast.success('Media block deleted');
                            }
                        }
                        return;
                    }
                }

                // 2. Handle Regular Image Clicks
                if (e.target.tagName === 'IMG') {
                    const img = e.target;
                    // Provide a simple prompt for now, or we could show an overlay
                    if (window.confirm("Do you want to delete this image?")) {
                        const blot = Quill.find(img);
                        quill.deleteText(quill.getIndex(blot), 1);
                        toast.success("Image deleted");
                    }
                }
            };

            container.addEventListener('click', handleClick);
            return () => container.removeEventListener('click', handleClick);
        }
    }, [editMode]);

    // Extract charts from content to show in the manager
    useEffect(() => {
        const timer = setTimeout(() => {
            if (quillRef.current) {
                const quill = quillRef.current.getEditor();
                const chartBlots = quill.scroll.descendants(Quill.import('blots/embed') || Quill.import('blots/block')).filter(blot => blot.statics.blotName === 'chart');

                const charts = chartBlots.map(blot => {
                    const node = blot.domNode;
                    const rawData = node.getAttribute('data-chart');
                    if (!rawData) return null; // Ignore placeholders without data

                    try {
                        const data = JSON.parse(decodeURIComponent(escape(atob(rawData))));
                        return { id: Math.random().toString(36).substr(2, 9), blot, data };
                    } catch (e) {
                        return null; // Strict: ignore corrupted data
                    }
                }).filter(Boolean);
                setExtractedCharts(charts);

                // Extract Media Blocks (Images, GIFs, Videos)
                const mediaBlots = quill.scroll
                    .descendants(Quill.import('blots/embed') || Quill.import('blots/block'))
                    .filter((blot) =>
                        ['mediaImage', 'mediaGif', 'mediaVideo'].includes(blot.statics.blotName)
                    );

                const mediaList = mediaBlots
                    .map((blot) => {
                        const node = blot.domNode;
                        const blotName = blot.statics.blotName;
                        const type = blotName === 'mediaVideo' ? 'video' : blotName === 'mediaGif' ? 'gif' : 'image';
                        const attr =
                            type === 'video'
                                ? 'data-media-video'
                                : type === 'gif'
                                ? 'data-media-gif'
                                : 'data-media-image';
                        const raw = node.getAttribute(attr);
                        if (!raw) return null;
                        try {
                            const data = decodeEmbedData(raw);
                            return { id: Math.random().toString(36).substr(2, 9), blot, type, data };
                        } catch {
                            return null;
                        }
                    })
                    .filter(Boolean);
                setExtractedMedia(mediaList);
            }
        }, 500); // Debounce
        return () => clearTimeout(timer);
    }, [formData.content]);

    const handleClearAll = () => {
        if (window.confirm("Are you sure you want to clear the entire description? This cannot be undone.")) {
            setFormData(prev => ({ ...prev, content: '' }));
            toast.success("Content cleared");
        }
    };

    const handleDeleteChartFromList = (blot) => {
        const quill = quillRef.current.getEditor();
        const index = quill.getIndex(blot);
        quill.deleteText(index, 1);
        toast.success("Chart removed");
    };

    const handleEditChartFromList = (blot, data) => {
        setEditingChartInfo({ node: blot.domNode, data });
        setIsChartModalOpen(true);
    };

    const handleDeleteBlog = async () => {
        if (!existingBlog) return;
        if (window.confirm("CRITICAL: Are you sure you want to delete this entire blog post? This action is permanent.")) {
            try {
                setLoading(true);
                await deleteDoc(doc(db, "blogs", existingBlog.id));
                toast.success("Blog post deleted");
                if (onClose) onClose();
                else navigate('/admin/dashboard');
            } catch (error) {
                toast.error("Delete failed: " + error.message);
            } finally {
                setLoading(false);
            }
        }
    };

    const imageHandler = useCallback(() => {
        openMediaModal({ initialTab: 'library', selectionMode: 'block' });
    }, [openMediaModal]);

    const modules = useMemo(() => ({
        toolbar: {
            container: [
                [{ 'header': [1, 2, 3, false] }],
                [{ 'size': ['small', false, 'large', 'huge'] }],
                ['bold', 'italic', 'underline', 'strike'],
                [{ 'color': [] }, { 'background': [] }],
                ['blockquote', { 'list': 'ordered' }, { 'list': 'bullet' }],
                ['link', 'image', 'code-block'],
                ['clean']
            ],
            handlers: {
                image: imageHandler,
                'code-block': chartHandler
            }
        }
    }), [imageHandler, chartHandler]);

    useEffect(() => {
        if (existingBlog) {
            setFormData({
                title: existingBlog.title || '',
                excerpt: existingBlog.excerpt || '',
                content: existingBlog.content || '',
                category: existingBlog.category || 'Market Trends & Analytics',
                image: null,
                imageUrl: existingBlog.image || '',
                author: existingBlog.author || '',
                keywords: existingBlog.keywords ? existingBlog.keywords.join(', ') : '',
                linkedInUrl: existingBlog.linkedInUrl || ''
            });
        }
    }, [existingBlog]);


    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleImageChange = (e) => {
        if (e.target.files[0]) {
            setFormData(prev => ({ ...prev, image: e.target.files[0] }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            let imageUrl = formData.imageUrl;

            if (formData.image) {
                imageUrl = await uploadToCloudinary(formData.image);
            }

            // Cleanup content: Remove empty chart placeholders or ghost divs
            // Use DOMParser for robust cleaning instead of brittle regex
            const parser = new DOMParser();
            const tempDoc = parser.parseFromString(formData.content, 'text/html');
            const placeholders = tempDoc.querySelectorAll('.custom-chart-placeholder');

            placeholders.forEach(p => {
                if (!p.getAttribute('data-chart')) {
                    p.remove();
                }
            });

            const cleanContent = tempDoc.body.innerHTML;

            const blogData = {
                title: formData.title,
                excerpt: formData.excerpt,
                content: cleanContent,
                category: formData.category,
                image: imageUrl,
                author: formData.author,
                keywords: formData.keywords.split(',').map(k => k.trim()).filter(k => k),
                linkedInUrl: formData.linkedInUrl,
                slug: generateSlug(formData.title),
                updatedAt: serverTimestamp()
            };

            if (existingBlog) {
                await updateDoc(doc(db, "blogs", existingBlog.id), blogData);
                toast.success("Blog updated successfully!");
                if (onClose) onClose();
            } else {
                blogData.createdAt = serverTimestamp();
                // For sorting reasons we might want a simple date string too, but timestamp is better
                blogData.date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                blogData.likesCount = 0;
                blogData.commentsCount = 0;

                await addDoc(collection(db, "blogs"), blogData);
                toast.success("Blog created successfully!");
                if (onClose) {
                    onClose();
                } else {
                    navigate('/admin/dashboard');
                }
            }
        } catch (error) {
            console.error("Error saving blog:", error);
            toast.error(`Failed to save blog: ${error.message || 'Unknown error'}`);
        } finally {
            setLoading(false);
        }
    };

    const [rightPanelOpen, setRightPanelOpen] = useState(true);

    const wordCount = useMemo(() => {
        const text = formData.content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        return text ? text.split(' ').length : 0;
    }, [formData.content]);

    const readTime = useMemo(() => Math.max(1, Math.ceil(wordCount / 200)), [wordCount]);

    return (
        <div className="fixed inset-0 z-[60] bg-bloom-dark flex flex-col text-white overflow-hidden">
            {/* ─── Top Bar ─── */}
            <div className="h-14 border-b border-white/10 bg-bloom-dark/95 backdrop-blur-xl flex items-center justify-between px-4 shrink-0">
                {/* Left: Back + Status */}
                <div className="flex items-center gap-3">
                    <button
                        onClick={onClose || (() => navigate('/admin/dashboard'))}
                        className="flex items-center gap-1.5 text-bloom-text-muted hover:text-white transition-colors group text-sm"
                    >
                        <ArrowLeft size={16} className="group-hover:-translate-x-0.5 transition-transform" />
                        <span className="hidden sm:inline">Dashboard</span>
                    </button>
                    <div className="w-px h-5 bg-white/10" />
                    <span className="text-xs font-bold text-bloom-primary tracking-wider uppercase">
                        {existingBlog ? 'Editing' : 'New Post'}
                    </span>
                    {formData.title && (
                        <>
                            <div className="w-px h-5 bg-white/10 hidden md:block" />
                            <span className="text-xs text-bloom-text-muted truncate max-w-[200px] hidden md:inline">{formData.title}</span>
                        </>
                    )}
                </div>

                {/* Center: Mode Toggle */}
                <div className="flex items-center gap-2">
                    <div className="flex bg-white/5 p-0.5 rounded-lg border border-white/5">
                        <button
                            type="button"
                            onClick={() => setEditMode('write')}
                            className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${editMode === 'write' ? 'bg-bloom-primary text-bloom-dark shadow-md' : 'text-gray-400 hover:text-white'}`}
                        >
                            Write
                        </button>
                        <button
                            type="button"
                            onClick={() => setEditMode('preview')}
                            className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${editMode === 'preview' ? 'bg-bloom-primary text-bloom-dark shadow-md' : 'text-gray-400 hover:text-white'}`}
                        >
                            Preview
                        </button>
                    </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2">
                    <span className="text-[10px] text-bloom-text-muted hidden lg:inline">{wordCount} words · {readTime} min read</span>
                    <div className="w-px h-5 bg-white/10 hidden lg:block" />
                    {existingBlog && (
                        <button
                            type="button"
                            onClick={handleDeleteBlog}
                            disabled={loading}
                            className="p-2 text-red-400/60 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                            title="Delete Blog"
                        >
                            <Trash2 size={16} />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 bg-bloom-primary text-bloom-dark font-bold px-4 py-1.5 rounded-lg hover:bg-white transition-all text-sm shadow-lg shadow-bloom-primary/10"
                    >
                        {loading ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-bloom-dark" />
                        ) : (
                            <>
                                <Save size={14} />
                                {existingBlog ? 'Update' : 'Publish'}
                            </>
                        )}
                    </button>
                    <div className="w-px h-5 bg-white/10" />
                    <button
                        type="button"
                        onClick={() => setRightPanelOpen(!rightPanelOpen)}
                        className={`p-2 rounded-lg transition-all ${rightPanelOpen ? 'bg-white/10 text-white' : 'text-bloom-text-muted hover:text-white hover:bg-white/5'}`}
                        title="Toggle Settings Panel"
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M10 2v12M2 2h12a1 1 0 011 1v10a1 1 0 01-1 1H2a1 1 0 01-1-1V3a1 1 0 011-1z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
                    </button>
                </div>
            </div>

            {/* ─── Main Body: Canvas + Right Settings Panel ─── */}
            <div className="flex flex-1 overflow-hidden">

                {/* ─── Center Canvas ─── */}
                <div className="flex-1 overflow-y-auto">
                    <div className="max-w-4xl mx-auto py-8 px-6">

                        {editMode === 'write' ? (
                            <div className="space-y-6">
                                {/* Title Input — Inline */}
                                <input
                                    type="text"
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    className="w-full bg-transparent text-3xl md:text-4xl font-bold placeholder-white/20 focus:outline-none border-none py-2"
                                    placeholder="Your blog title..."
                                    required
                                />

                                {/* Excerpt — Inline */}
                                <textarea
                                    name="excerpt"
                                    value={formData.excerpt}
                                    onChange={handleChange}
                                    rows="2"
                                    className="w-full bg-transparent text-lg text-bloom-text-muted placeholder-white/15 focus:outline-none border-none resize-none leading-relaxed"
                                    placeholder="Write a short excerpt or summary..."
                                    required
                                />

                                <div className="h-px bg-white/5" />

                                {/* Quick Media Insert Bar */}
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => openMediaModal({ initialTab: 'library', selectionMode: 'block' })}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all"
                                    >
                                        <ImageIcon size={13} className="text-bloom-primary" />
                                        Image / GIF
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openMediaModal({ initialTab: 'video', selectionMode: 'block' })}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all"
                                    >
                                        <Video size={13} className="text-bloom-blue" />
                                        Video
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setIsChartModalOpen(true)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/15 text-xs font-semibold text-white transition-all"
                                    >
                                        <BarChart2 size={13} className="text-emerald-400" />
                                        Chart
                                    </button>
                                    <div className="flex-1" />
                                    <button
                                        type="button"
                                        onClick={handleClearAll}
                                        className="text-[10px] font-bold text-red-400/50 hover:text-red-400 transition-colors uppercase tracking-widest"
                                    >
                                        Clear All
                                    </button>
                                </div>

                                {/* Rich Text Editor */}
                                <div className="bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden focus-within:border-bloom-primary/50 transition-colors">
                                    <ReactQuill
                                        ref={quillRef}
                                        theme="snow"
                                        value={formData.content}
                                        onChange={(content) => setFormData(prev => ({ ...prev, content }))}
                                        style={{ minHeight: '500px' }}
                                        className="text-white cms-quill-editor"
                                        modules={modules}
                                        formats={[
                                            'header', 'size',
                                            'bold', 'italic', 'underline', 'strike', 'blockquote',
                                            'list', 'bullet',
                                            'link', 'image', 'code-block', 'chart',
                                            'mediaImage', 'mediaGif', 'mediaVideo',
                                            'color', 'background'
                                        ]}
                                    />
                                </div>

                                {/* Media Blocks Manager Panel */}
                                {extractedMedia.length > 0 && (
                                    <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4">
                                        <div className="flex items-center gap-2 mb-3">
                                            <Film size={14} className="text-bloom-blue" />
                                            <h3 className="text-xs font-bold text-bloom-text-muted uppercase tracking-wider">Media ({extractedMedia.length})</h3>
                                        </div>
                                        <div className="space-y-1.5">
                                            {extractedMedia.map((item) => (
                                                <div key={item.id} className="flex items-center justify-between py-2 px-3 bg-white/[0.02] rounded-lg border border-white/5 hover:border-white/10 transition-all group">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <span className="px-1.5 py-0.5 rounded bg-white/10 text-[9px] font-bold uppercase text-bloom-primary shrink-0">
                                                            {item.type}
                                                        </span>
                                                        <span className="text-xs font-medium text-white truncate">
                                                            {item.type === 'video'
                                                                ? (item.data.title || item.data.originalUrl)
                                                                : (item.data.alt || item.data.caption || 'Media')}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-0.5 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => openMediaModal({
                                                                initialTab: item.type === 'video' ? 'video' : 'library',
                                                                selectionMode: 'block',
                                                                editingMedia: { type: item.type, data: item.data },
                                                                editingNode: item.blot.domNode,
                                                            })}
                                                            className="p-1.5 text-gray-500 hover:text-bloom-primary transition-colors opacity-0 group-hover:opacity-100"
                                                        >
                                                            <Edit2 size={13} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const quill = quillRef.current.getEditor();
                                                                quill.deleteText(quill.getIndex(item.blot), 1);
                                                                toast.success('Media removed');
                                                            }}
                                                            className="p-1.5 text-gray-500 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                                                        >
                                                            <Trash2 size={13} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Charts Manager Panel */}
                                {extractedCharts.length > 0 && (
                                    <div className="bg-white/[0.02] border border-white/5 rounded-xl p-4">
                                        <div className="flex items-center gap-2 mb-3">
                                            <BarChart2 size={14} className="text-bloom-primary" />
                                            <h3 className="text-xs font-bold text-bloom-text-muted uppercase tracking-wider">Charts ({extractedCharts.length})</h3>
                                        </div>
                                        <div className="space-y-1.5">
                                            {extractedCharts.map((item) => (
                                                <div key={item.id} className="flex items-center justify-between py-2 px-3 bg-white/[0.02] rounded-lg border border-white/5 hover:border-white/10 transition-all group">
                                                    <div className="flex flex-col gap-0.5">
                                                        <span className="text-xs font-semibold text-white leading-none">{item.data.title || 'Untitled Chart'}</span>
                                                        <span className="text-[9px] text-bloom-text-muted uppercase tracking-widest">{item.data.type} chart</span>
                                                    </div>
                                                    <div className="flex items-center gap-0.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleEditChartFromList(item.blot, item.data)}
                                                            className="p-1.5 text-gray-500 hover:text-bloom-primary transition-colors opacity-0 group-hover:opacity-100"
                                                        >
                                                            <Edit2 size={13} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteChartFromList(item.blot)}
                                                            className="p-1.5 text-gray-500 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                                                        >
                                                            <Trash2 size={13} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* ─── Preview Mode ─── */
                            <div>
                                {/* Cover preview */}
                                {formData.imageUrl && (
                                    <img
                                        src={formData.imageUrl}
                                        alt="Cover"
                                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = defaultCover; }}
                                        className="w-full h-64 object-cover rounded-2xl mb-8"
                                    />
                                )}
                                <div className="mb-2">
                                    <span className="text-xs font-bold text-bloom-primary uppercase tracking-widest">{formData.category}</span>
                                </div>
                                <h1 className="text-3xl md:text-4xl font-bold mb-4">{formData.title || 'Untitled'}</h1>
                                <p className="text-bloom-text-muted mb-2 text-lg">{formData.excerpt}</p>
                                <div className="flex items-center gap-3 text-xs text-bloom-text-muted mb-8">
                                    <span>By {formData.author || 'Admin'}</span>
                                    <span>·</span>
                                    <span>{readTime} min read</span>
                                </div>
                                <div className="h-px bg-white/5 mb-8" />
                                <div className="bg-white/[0.02] border border-white/5 rounded-xl p-8 min-h-[400px]">
                                    <BlogRenderer content={formData.content} />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* ─── Right Settings Panel ─── */}
                <div className={`border-l border-white/10 bg-bloom-dark/50 backdrop-blur-xl overflow-y-auto transition-all duration-300 shrink-0 ${rightPanelOpen ? 'w-80' : 'w-0 border-l-0'}`}>
                    {rightPanelOpen && (
                        <div className="w-80 p-5 space-y-5">
                            {/* Panel Header */}
                            <div className="flex items-center justify-between">
                                <h2 className="text-xs font-bold uppercase tracking-widest text-bloom-text-muted">Post Settings</h2>
                                <button onClick={() => setRightPanelOpen(false)} className="p-1 text-bloom-text-muted hover:text-white transition-colors rounded">
                                    <X size={14} />
                                </button>
                            </div>

                            {/* Cover Image */}
                            <div>
                                <label className="text-[11px] font-bold uppercase tracking-wider text-bloom-text-muted mb-2 block">Cover Image</label>
                                <div className="relative group">
                                    <img
                                        src={formData.imageUrl || defaultCover}
                                        alt="Cover"
                                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = defaultCover; }}
                                        className="w-full h-36 object-cover rounded-xl border border-white/10"
                                    />
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center gap-2">
                                        <label className="cursor-pointer p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors">
                                            <Upload size={16} />
                                            <input type="file" onChange={handleImageChange} className="hidden" accept=".jpg,.jpeg,.png,.webp,.gif,image/*" />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => openMediaModal({ initialTab: 'library', selectionMode: 'url-only' })}
                                            className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition-colors"
                                        >
                                            <ImageIcon size={16} />
                                        </button>
                                    </div>
                                </div>
                                {formData.image && <span className="text-[10px] text-bloom-primary mt-1.5 block truncate">{formData.image.name}</span>}
                            </div>

                            <div className="h-px bg-white/5" />

                            {/* Category */}
                            <div>
                                <label className="text-[11px] font-bold uppercase tracking-wider text-bloom-text-muted mb-1.5 block">Category</label>
                                <select
                                    name="category"
                                    value={formData.category}
                                    onChange={handleChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-bloom-primary transition-colors text-white"
                                >
                                    {dynamicCategories.map(cat => (
                                        <option key={cat} value={cat}>{cat}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Author */}
                            <div>
                                <label className="text-[11px] font-bold uppercase tracking-wider text-bloom-text-muted mb-1.5 block">Author</label>
                                <input
                                    type="text"
                                    name="author"
                                    value={formData.author}
                                    onChange={handleChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-bloom-primary transition-colors"
                                    placeholder="Author name"
                                />
                            </div>

                            <div className="h-px bg-white/5" />

                            {/* LinkedIn URL */}
                            <div>
                                <label className="text-[11px] font-bold uppercase tracking-wider text-bloom-text-muted mb-1.5 block">LinkedIn URL</label>
                                <input
                                    type="url"
                                    name="linkedInUrl"
                                    value={formData.linkedInUrl}
                                    onChange={handleChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-bloom-primary transition-colors"
                                    placeholder="https://linkedin.com/pulse/..."
                                />
                                <p className="text-[10px] text-bloom-text-muted/60 mt-1 leading-tight">
                                    Redirects to this LinkedIn post instead of internal page.
                                </p>
                            </div>

                            <div className="h-px bg-white/5" />

                            {/* Keywords */}
                            <div>
                                <label className="text-[11px] font-bold uppercase tracking-wider text-bloom-text-muted mb-1.5 block">Keywords</label>
                                <input
                                    type="text"
                                    name="keywords"
                                    value={formData.keywords}
                                    onChange={handleChange}
                                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-bloom-primary transition-colors"
                                    placeholder="AI, Real Estate, Technology"
                                />
                                {formData.keywords && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                        {formData.keywords.split(',').map((k, i) => k.trim() && (
                                            <span key={i} className="px-2 py-0.5 rounded-full bg-bloom-primary/10 text-bloom-primary text-[10px] font-semibold">{k.trim()}</span>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="h-px bg-white/5" />

                            {/* Stats */}
                            <div>
                                <label className="text-[11px] font-bold uppercase tracking-wider text-bloom-text-muted mb-2 block">Stats</label>
                                <div className="grid grid-cols-2 gap-2">
                                    <div className="bg-white/[0.03] rounded-lg p-3 text-center">
                                        <div className="text-lg font-bold text-white">{wordCount}</div>
                                        <div className="text-[9px] text-bloom-text-muted uppercase tracking-widest">Words</div>
                                    </div>
                                    <div className="bg-white/[0.03] rounded-lg p-3 text-center">
                                        <div className="text-lg font-bold text-white">{readTime} min</div>
                                        <div className="text-[9px] text-bloom-text-muted uppercase tracking-widest">Read Time</div>
                                    </div>
                                    <div className="bg-white/[0.03] rounded-lg p-3 text-center">
                                        <div className="text-lg font-bold text-white">{extractedMedia.length}</div>
                                        <div className="text-[9px] text-bloom-text-muted uppercase tracking-widest">Media</div>
                                    </div>
                                    <div className="bg-white/[0.03] rounded-lg p-3 text-center">
                                        <div className="text-lg font-bold text-white">{extractedCharts.length}</div>
                                        <div className="text-[9px] text-bloom-text-muted uppercase tracking-widest">Charts</div>
                                    </div>
                                </div>
                            </div>

                            {/* Publish / Delete */}
                            <div className="pt-2 space-y-2">
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={loading}
                                    className="w-full bg-bloom-primary text-bloom-dark font-bold py-2.5 rounded-lg hover:bg-white transition-all text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-bloom-primary/10"
                                >
                                    {loading ? (
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-bloom-dark" />
                                    ) : (
                                        <>
                                            <Save size={14} />
                                            {existingBlog ? 'Update Post' : 'Publish Post'}
                                        </>
                                    )}
                                </button>

                                {existingBlog && (
                                    <button
                                        type="button"
                                        onClick={handleDeleteBlog}
                                        disabled={loading}
                                        className="w-full bg-red-500/5 text-red-400 border border-red-500/10 font-semibold py-2 rounded-lg hover:bg-red-500 hover:text-white transition-all text-xs flex items-center justify-center gap-1.5"
                                    >
                                        <Trash2 size={13} />
                                        Delete Post
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Modals */}
            <ChartModal
                isOpen={isChartModalOpen}
                onClose={handleCloseChartModal}
                onInsert={handleInsertChart}
                editingData={editingChartInfo?.data}
            />
            <MediaLibraryModal
                isOpen={mediaModal.isOpen}
                onClose={closeMediaModal}
                onInsertMedia={handleInsertMedia}
                initialTab={mediaModal.initialTab}
                editingMedia={mediaModal.editingMedia}
                selectionMode={mediaModal.selectionMode}
            />
        </div>
    );
};

export default BlogEditor;
