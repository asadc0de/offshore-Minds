import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { uploadToCloudinary } from '../../utils/cloudinary';
import { generateSlug } from '../../utils/slug';
import { db, auth } from '../../firebase';
import { collection, addDoc, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import {
    ArrowLeft, Upload, Save, X, BarChart2, Trash2, Edit2, Image as ImageIcon, Video, Film,
    Eye, Layers, Sliders, Search, Smartphone, Tablet, Monitor, PanelLeftClose, PanelLeftOpen,
    PanelRightClose, PanelRightOpen, Type, FileText, List, ListOrdered, Quote, Link2, Eraser,
    ExternalLink, Hash, Sparkles, Heading1, Heading2, Heading3, Globe,
    Undo, Redo, FileUp, Download, FileDown
} from 'lucide-react';
import { getCachedCategories, getCategories } from '../../utils/categoryStorage';
import { importWordToBlog, exportBlogToWord, downloadWordTemplate } from '../../utils/blogWordIO';
import defaultCover from '../../assets/cover.webp';
import ReactQuill, { Quill } from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import ChartModal from './ChartModal';
import MediaLibraryModal from './MediaLibraryModal';
import BlogRenderer from '../blog/BlogRenderer';
import ThemeToggle from '../common/ThemeToggle';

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
                ? `${(parsed.provider || 'video').toUpperCase()}, ${parsed.title || parsed.originalUrl || 'External Video'}`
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
        heroImage: null, // File object for optional separate hero image
        heroImageUrl: '', // URL string for optional separate hero image
        showHeroImage: existingBlog ? existingBlog.showHeroImage !== false : true,
        author: existingBlog ? existingBlog.author : (auth.currentUser?.displayName || 'Admin'),
        keywords: existingBlog ? (existingBlog.keywords ? existingBlog.keywords.join(', ') : '') : '',
        linkedInUrl: existingBlog ? (existingBlog.linkedInUrl || '') : '',
        socialDescription: existingBlog ? (existingBlog.socialDescription || '') : '',
        linkedinCaption: existingBlog ? (existingBlog.linkedinCaption || '') : ''
    });

    // ── Global + Per-Section Undo / Redo History ─────────────────────────────
    const wordInputRef = useRef(null);
    const [importingWord, setImportingWord] = useState(false);
    const [history, setHistory] = useState([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const skipHistoryRef = useRef(false);
    const historyTimerRef = useRef(null);

    const makeSnapshot = useCallback((fd) => ({
        title: fd.title || '',
        excerpt: fd.excerpt || '',
        content: fd.content || '',
        category: fd.category || 'Market Trends & Analytics',
        imageUrl: fd.imageUrl || '',
        heroImageUrl: fd.heroImageUrl || '',
        showHeroImage: fd.showHeroImage !== false,
        author: fd.author || '',
        keywords: fd.keywords || '',
        linkedInUrl: fd.linkedInUrl || '',
        socialDescription: fd.socialDescription || '',
        linkedinCaption: fd.linkedinCaption || '',
    }), []);

    // Initialize history once
    useEffect(() => {
        if (history.length === 0) {
            setHistory([makeSnapshot(formData)]);
            setHistoryIndex(0);
        }
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Record debounced snapshots whenever formData changes
    useEffect(() => {
        if (skipHistoryRef.current) {
            skipHistoryRef.current = false;
            return;
        }
        if (history.length === 0) return;

        if (historyTimerRef.current) clearTimeout(historyTimerRef.current);
        historyTimerRef.current = setTimeout(() => {
            const snap = makeSnapshot(formData);
            const current = history[historyIndex];
            if (current && JSON.stringify(current) === JSON.stringify(snap)) return;

            setHistory((prev) => {
                const sliced = prev.slice(0, historyIndex + 1);
                const next = [...sliced, snap].slice(-40);
                setHistoryIndex(next.length - 1);
                return next;
            });
        }, 400);

        return () => {
            if (historyTimerRef.current) clearTimeout(historyTimerRef.current);
        };
    }, [formData, history, historyIndex, makeSnapshot]);

    const canUndo = historyIndex > 0;
    const canRedo = historyIndex >= 0 && historyIndex < history.length - 1;

    const handleUndo = useCallback(() => {
        if (!canUndo) return;
        const targetIdx = historyIndex - 1;
        const snap = history[targetIdx];
        if (!snap) return;
        skipHistoryRef.current = true;
        setHistoryIndex(targetIdx);
        setFormData((prev) => ({ ...prev, ...snap }));
        toast('Undid last change', { duration: 1200 });
    }, [canUndo, history, historyIndex]);

    const handleRedo = useCallback(() => {
        if (!canRedo) return;
        const targetIdx = historyIndex + 1;
        const snap = history[targetIdx];
        if (!snap) return;
        skipHistoryRef.current = true;
        setHistoryIndex(targetIdx);
        setFormData((prev) => ({ ...prev, ...snap }));
        toast('Redid change', { duration: 1200 });
    }, [canRedo, history, historyIndex]);

    // Keyboard shortcuts: Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z
    useEffect(() => {
        const onKeyDown = (e) => {
            if (!(e.ctrlKey || e.metaKey)) return;
            const key = e.key.toLowerCase();
            const isQuill = e.target?.closest?.('.ql-editor');
            // Let Quill handle native typing undo when focused inside Quill unless Shift is used for global
            if (isQuill && key === 'z' && !e.shiftKey) return;
            if (key === 'z' && !e.shiftKey) {
                e.preventDefault();
                handleUndo();
            } else if ((key === 'z' && e.shiftKey) || key === 'y') {
                e.preventDefault();
                handleRedo();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [handleUndo, handleRedo]);

    const handleWordImportFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';
        setImportingWord(true);
        try {
            const imported = await importWordToBlog(file);
            let matchedCategory = formData.category;
            if (imported.category && dynamicCategories?.length) {
                const found = dynamicCategories.find(
                    (c) => c.toLowerCase() === imported.category.toLowerCase()
                );
                matchedCategory = found || imported.category;
            }
            setFormData((prev) => ({
                ...prev,
                title: imported.title || prev.title,
                excerpt: imported.excerpt || prev.excerpt,
                category: matchedCategory,
                author: imported.author || prev.author,
                keywords: imported.keywords || prev.keywords,
                linkedInUrl: imported.linkedInUrl || prev.linkedInUrl,
                content: imported.content || prev.content,
            }));
            toast.success(
                imported.chartsImported > 0
                    ? `Imported Word file + ${imported.chartsImported} interactive chart(s)!`
                    : 'Word document imported into Blog Studio!'
            );
        } catch (err) {
            console.error('Word import failed:', err);
            toast.error('Could not import Word file. Make sure it is a valid .docx file.');
        } finally {
            setImportingWord(false);
        }
    };

    const handleWordExport = async () => {
        try {
            await exportBlogToWord(formData, generateSlug(formData.title || 'blog-post'));
            toast.success('Exported blog to Word (.docx)!');
        } catch (err) {
            console.error('Word export failed:', err);
            toast.error('Failed to export Word file.');
        }
    };

    const handleDownloadTemplate = async () => {
        try {
            await downloadWordTemplate();
            toast.success('Sample Word template downloaded!');
        } catch (err) {
            toast.error('Failed to download template.');
        }
    };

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
        if (mediaModal.selectionMode === 'hero-url-only') {
            setFormData((prev) => ({
                ...prev,
                heroImage: null,
                heroImageUrl: data.url,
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
            const loaded = {
                title: existingBlog.title || '',
                excerpt: existingBlog.excerpt || '',
                content: existingBlog.content || '',
                category: existingBlog.category || 'Market Trends & Analytics',
                image: null,
                imageUrl: existingBlog.image || '',
                heroImage: null,
                heroImageUrl: existingBlog.heroImage || '',
                showHeroImage: existingBlog.showHeroImage !== false,
                author: existingBlog.author || '',
                keywords: existingBlog.keywords ? existingBlog.keywords.join(', ') : '',
                linkedInUrl: existingBlog.linkedInUrl || '',
                socialDescription: existingBlog.socialDescription || '',
                linkedinCaption: existingBlog.linkedinCaption || ''
            };
            skipHistoryRef.current = true;
            setFormData(loaded);
            setHistory([makeSnapshot(loaded)]);
            setHistoryIndex(0);
        }
    }, [existingBlog, makeSnapshot]);


    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleImageChange = (e) => {
        if (e.target.files[0]) {
            setFormData(prev => ({ ...prev, image: e.target.files[0] }));
        }
    };

    const handleHeroImageChange = (e) => {
        if (e.target.files[0]) {
            setFormData(prev => ({ ...prev, heroImage: e.target.files[0] }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            let imageUrl = formData.imageUrl;
            let heroImageUrl = formData.heroImageUrl || '';

            if (formData.image) {
                imageUrl = await uploadToCloudinary(formData.image);
            }
            if (formData.heroImage) {
                heroImageUrl = await uploadToCloudinary(formData.heroImage);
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
                heroImage: heroImageUrl,
                showHeroImage: formData.showHeroImage !== false,
                author: formData.author,
                keywords: formData.keywords.split(',').map(k => k.trim()).filter(k => k),
                linkedInUrl: formData.linkedInUrl,
                socialDescription: (formData.socialDescription || '').replace(/[—–]/g, ', '),
                linkedinCaption: (formData.linkedinCaption || '').replace(/[—–]/g, ', '),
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

    const [showLeftSidebar, setShowLeftSidebar] = useState(true);
    const [showRightSidebar, setShowRightSidebar] = useState(true);
    const [leftTab, setLeftTab] = useState('blocks'); // 'blocks' | 'outline'
    const [rightTab, setRightTab] = useState('post'); // 'post' | 'seo'
    const [deviceViewport, setDeviceViewport] = useState('desktop'); // 'mobile' | 'tablet' | 'desktop'
    const [blockSearch, setBlockSearch] = useState('');

    const wordCount = useMemo(() => {
        const text = formData.content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        return text ? text.split(' ').length : 0;
    }, [formData.content]);

    const readTime = useMemo(() => Math.max(1, Math.ceil(wordCount / 200)), [wordCount]);
    const previewSlug = useMemo(() => generateSlug(formData.title || 'untitled-blog'), [formData.title]);

    const extractedHeadings = useMemo(() => {
        if (!formData.content) return [];
        try {
            const parser = new DOMParser();
            const docObj = parser.parseFromString(formData.content, 'text/html');
            return Array.from(docObj.querySelectorAll('h1, h2, h3')).map((el, idx) => ({
                id: `h-${idx}`,
                tag: el.tagName.toLowerCase(),
                text: el.textContent?.trim() || 'Untitled Heading',
            }));
        } catch {
            return [];
        }
    }, [formData.content]);

    const outlineCount = extractedHeadings.length + extractedMedia.length + extractedCharts.length;

    const insertBlockAction = useCallback((action) => {
        if (action === 'media-image') {
            openMediaModal({ initialTab: 'library', selectionMode: 'block' });
            return;
        }
        if (action === 'media-video') {
            openMediaModal({ initialTab: 'video', selectionMode: 'block' });
            return;
        }
        if (action === 'chart') {
            setIsChartModalOpen(true);
            return;
        }
        if (action === 'cover-upload') {
            openMediaModal({ initialTab: 'library', selectionMode: 'url-only' });
            return;
        }
        if (action === 'import-word') {
            wordInputRef.current?.click();
            return;
        }
        if (action === 'export-word') {
            handleWordExport();
            return;
        }
        if (action === 'word-template') {
            handleDownloadTemplate();
            return;
        }
        if (action === 'undo') {
            handleUndo();
            return;
        }
        if (action === 'redo') {
            handleRedo();
            return;
        }
        if (action === 'clear-all') {
            handleClearAll();
            return;
        }

        if (editMode !== 'write') setEditMode('write');
        const quill = quillRef.current?.getEditor();
        if (!quill) return;

        quill.focus();
        const range = quill.getSelection(true) || { index: quill.getLength(), length: 0 };

        switch (action) {
            case 'h1':
                quill.insertText(range.index, '\n');
                quill.formatLine(range.index + 1, 1, 'header', 1);
                quill.setSelection(range.index + 1, 0);
                break;
            case 'h2':
                quill.insertText(range.index, '\n');
                quill.formatLine(range.index + 1, 1, 'header', 2);
                quill.setSelection(range.index + 1, 0);
                break;
            case 'h3':
                quill.insertText(range.index, '\n');
                quill.formatLine(range.index + 1, 1, 'header', 3);
                quill.setSelection(range.index + 1, 0);
                break;
            case 'paragraph':
                quill.insertText(range.index, '\n');
                quill.formatLine(range.index + 1, 1, 'header', false);
                quill.setSelection(range.index + 1, 0);
                break;
            case 'blockquote':
                quill.formatLine(range.index, 1, 'blockquote', true);
                break;
            case 'bullet':
                quill.formatLine(range.index, 1, 'list', 'bullet');
                break;
            case 'ordered':
                quill.formatLine(range.index, 1, 'list', 'ordered');
                break;
            case 'link': {
                const url = window.prompt('Enter link URL (https://...)');
                if (url) {
                    if (range.length > 0) {
                        quill.formatText(range.index, range.length, 'link', url);
                    } else {
                        const text = window.prompt('Enter link text', url) || url;
                        quill.insertText(range.index, text, 'link', url);
                    }
                }
                break;
            }
            case 'clean':
                if (range.length > 0) {
                    quill.removeFormat(range.index, range.length);
                } else {
                    quill.formatLine(range.index, 1, 'header', false);
                    quill.formatLine(range.index, 1, 'blockquote', false);
                    quill.formatLine(range.index, 1, 'list', false);
                }
                break;
            default:
                break;
        }
    }, [editMode, openMediaModal]);

    const blogBlockGroups = useMemo(() => ([
        {
            category: 'TEXT & STRUCTURE',
            items: [
                { id: 'h1', name: 'Heading 1', icon: Heading1 },
                { id: 'h2', name: 'Heading 2', icon: Heading2 },
                { id: 'h3', name: 'Heading 3', icon: Heading3 },
                { id: 'paragraph', name: 'Paragraph', icon: Type },
                { id: 'blockquote', name: 'Callout Quote', icon: Quote },
                { id: 'bullet', name: 'Bullet List', icon: List },
                { id: 'ordered', name: 'Numbered List', icon: ListOrdered },
                { id: 'clean', name: 'Clear Format', icon: Eraser },
            ]
        },
        {
            category: 'MEDIA & DATA',
            items: [
                { id: 'media-image', name: 'Image / GIF', icon: ImageIcon },
                { id: 'media-video', name: 'Video Embed', icon: Video },
                { id: 'chart', name: 'Interactive Chart', icon: BarChart2 },
                { id: 'link', name: 'Hyperlink', icon: Link2 },
            ]
        },
        {
            category: 'WORD IMPORT / EXPORT',
            items: [
                { id: 'import-word', name: 'Import .docx', icon: FileUp },
                { id: 'export-word', name: 'Export .docx', icon: Download },
                { id: 'word-template', name: 'Word Template', icon: FileDown },
            ]
        },
        {
            category: 'QUICK ACTIONS',
            items: [
                { id: 'undo', name: 'Undo', icon: Undo },
                { id: 'redo', name: 'Redo', icon: Redo },
                { id: 'cover-upload', name: 'Cover Library', icon: Film },
                { id: 'clear-all', name: 'Clear Content', icon: Trash2 },
            ]
        }
    ]), []);

    const previewOnly = editMode === 'preview';

    return (
        <div className="fixed inset-0 z-[60] bg-slate-50 dark:bg-bloom-dark flex flex-col text-slate-900 dark:text-white overflow-hidden">
            {/* ─── Top Studio Header (Matches CMS PageBuilder) ─── */}
            <header className="h-14 bg-white dark:bg-bloom-dark border-b border-slate-200 dark:border-white/10 px-4 flex items-center justify-between shrink-0 z-30">
                {/* Left: Back + Status + Slug */}
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={onClose || (() => navigate('/admin/dashboard'))}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                    >
                        <ArrowLeft size={15} />
                        <span className="hidden sm:inline">Dashboard</span>
                    </button>

                    <div className="h-6 w-[1px] bg-slate-200 dark:bg-white/10 hidden sm:block" />

                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                existingBlog
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
                            }`}>
                                {existingBlog ? 'PUBLISHED' : 'NEW POST'}
                            </span>
                            <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[160px] sm:max-w-xs">
                                {formData.title || 'Untitled Blog Post'}
                            </span>
                        </div>
                        <div className="text-[11px] text-bloom-primary font-mono font-medium flex items-center gap-1.5">
                            <span className="truncate max-w-[200px]">/blogs/{previewSlug}</span>
                            {existingBlog && (
                                <a
                                    href={`/blogs/${existingBlog.slug || previewSlug}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-slate-400 hover:text-bloom-primary transition-colors"
                                    title="Open live blog in new tab"
                                >
                                    <ExternalLink size={11} />
                                </a>
                            )}
                        </div>
                    </div>
                </div>

                {/* Center: Responsive Viewport Switcher */}
                <div className="hidden lg:flex items-center gap-3">
                    <div className="flex items-center p-1 bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl">
                        <button
                            type="button"
                            onClick={() => setDeviceViewport('mobile')}
                            className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                                deviceViewport === 'mobile'
                                    ? 'bg-white dark:bg-white/20 text-bloom-primary dark:text-white shadow-sm'
                                    : 'text-slate-500 dark:text-gray-400'
                            }`}
                        >
                            <Smartphone size={13} />
                            <span>Phone</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setDeviceViewport('tablet')}
                            className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                                deviceViewport === 'tablet'
                                    ? 'bg-white dark:bg-white/20 text-bloom-primary dark:text-white shadow-sm'
                                    : 'text-slate-500 dark:text-gray-400'
                            }`}
                        >
                            <Tablet size={13} />
                            <span>Tablet</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setDeviceViewport('desktop')}
                            className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                                deviceViewport === 'desktop'
                                    ? 'bg-white dark:bg-white/20 text-bloom-primary dark:text-white shadow-sm'
                                    : 'text-slate-500 dark:text-gray-400'
                            }`}
                        >
                            <Monitor size={13} />
                            <span>Desktop</span>
                        </button>
                    </div>
                </div>

                {/* Right: Undo/Redo, Import/Export Word, Sidebar Toggles, Theme, Preview & Publish */}
                <div className="flex items-center gap-1.5 sm:gap-2">
                    <input
                        ref={wordInputRef}
                        type="file"
                        accept=".docx,.doc,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={handleWordImportFile}
                        className="hidden"
                    />

                    {/* Undo / Redo */}
                    <div className="hidden sm:flex items-center gap-0.5 mr-1 border-r border-slate-200 dark:border-white/10 pr-2">
                        <button
                            type="button"
                            onClick={handleUndo}
                            disabled={!canUndo}
                            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                            title="Undo (Ctrl+Z)"
                        >
                            <Undo size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={handleRedo}
                            disabled={!canRedo}
                            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
                            title="Redo (Ctrl+Y)"
                        >
                            <Redo size={15} />
                        </button>
                    </div>

                    {/* Import / Export Word */}
                    <button
                        type="button"
                        onClick={() => wordInputRef.current?.click()}
                        disabled={importingWord}
                        className="px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/30 rounded-xl transition-all flex items-center gap-1.5"
                        title="Import Blog & Charts from Word (.docx)"
                    >
                        <FileUp size={14} />
                        <span className="hidden xl:inline">{importingWord ? 'Importing...' : 'Import Word'}</span>
                    </button>

                    <button
                        type="button"
                        onClick={handleWordExport}
                        className="px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-gray-200 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 rounded-xl transition-all flex items-center gap-1.5"
                        title="Export Blog & Charts to Word (.docx)"
                    >
                        <Download size={14} />
                        <span className="hidden xl:inline">Export</span>
                    </button>

                    {!previewOnly && (
                        <div className="hidden md:flex items-center gap-1 mr-1 border-r border-slate-200 dark:border-white/10 pr-2">
                            <button
                                type="button"
                                onClick={() => setShowLeftSidebar(prev => !prev)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                    showLeftSidebar
                                        ? 'text-bloom-primary bg-bloom-primary/10'
                                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10'
                                }`}
                                title={showLeftSidebar ? 'Hide Left Sidebar' : 'Show Left Sidebar'}
                            >
                                {showLeftSidebar ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowRightSidebar(prev => !prev)}
                                className={`p-1.5 rounded-lg transition-colors ${
                                    showRightSidebar
                                        ? 'text-bloom-primary bg-bloom-primary/10'
                                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10'
                                }`}
                                title={showRightSidebar ? 'Hide Right Sidebar' : 'Show Right Sidebar'}
                            >
                                {showRightSidebar ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
                            </button>
                        </div>
                    )}

                    <ThemeToggle className="!p-1.5 !rounded-xl" />

                    <button
                        type="button"
                        onClick={() => setEditMode(previewOnly ? 'write' : 'preview')}
                        className={`px-3 py-2 text-xs font-bold rounded-xl border transition-all flex items-center gap-1.5 ${
                            previewOnly
                                ? 'bg-bloom-primary text-white border-bloom-primary'
                                : 'text-slate-700 dark:text-gray-200 bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10'
                        }`}
                    >
                        <Eye size={14} />
                        <span className="hidden sm:inline">{previewOnly ? 'Exit Preview' : 'Preview'}</span>
                    </button>

                    <button
                        type="button"
                        disabled={loading}
                        onClick={handleSubmit}
                        className="px-5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-bloom-primary to-bloom-blue hover:shadow-lg hover:shadow-bloom-primary/25 rounded-xl transition-all flex items-center gap-1.5 hover:scale-105 active:scale-95 disabled:opacity-50"
                    >
                        {loading ? (
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                        ) : (
                            <>
                                <Save size={15} />
                                <span>{existingBlog ? 'Update Blog' : 'Publish Blog'}</span>
                            </>
                        )}
                    </button>
                </div>
            </header>

            {/* ─── 3-COLUMN STUDIO LAYOUT ─── */}
            <div className="flex-1 min-h-0 flex overflow-hidden relative">

                {/* ── LEFT SIDEBAR: BLOCKS & OUTLINE ── */}
                {!previewOnly && showLeftSidebar && (
                    <aside className="w-72 bg-white dark:bg-bloom-dark border-r border-slate-200 dark:border-white/10 flex flex-col shrink-0 z-10 text-slate-800 dark:text-white">
                        {/* Tabs */}
                        <div className="p-3 border-b border-slate-200 dark:border-white/10 flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setLeftTab('blocks')}
                                className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                                    leftTab === 'blocks'
                                        ? 'bg-bloom-primary text-white shadow-md'
                                        : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5'
                                }`}
                            >
                                <Layers size={14} />
                                <span>Blocks</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setLeftTab('outline')}
                                className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                                    leftTab === 'outline'
                                        ? 'bg-bloom-primary text-white shadow-md'
                                        : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5'
                                }`}
                            >
                                <Sliders size={14} />
                                <span>Outline ({outlineCount})</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowLeftSidebar(false)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
                                title="Hide Left Sidebar"
                            >
                                <PanelLeftClose size={15} />
                            </button>
                        </div>

                        {leftTab === 'blocks' ? (
                            <div className="flex-1 flex flex-col overflow-hidden">
                                {/* Search */}
                                <div className="p-3 border-b border-slate-200 dark:border-white/10">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                                        <input
                                            type="text"
                                            value={blockSearch}
                                            onChange={(e) => setBlockSearch(e.target.value)}
                                            placeholder="Search blocks (e.g. Chart, Heading...)"
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary"
                                        />
                                    </div>
                                </div>

                                {/* Block Tiles */}
                                <div className="flex-1 overflow-y-auto p-3 space-y-5 custom-studio-scrollbar">
                                    {blogBlockGroups.map((group) => {
                                        const filtered = group.items.filter(item =>
                                            item.name.toLowerCase().includes(blockSearch.toLowerCase())
                                        );
                                        if (filtered.length === 0) return null;
                                        return (
                                            <div key={group.category}>
                                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-500 px-2 mb-2">
                                                    {group.category}
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    {filtered.map((item) => {
                                                        const IconComp = item.icon;
                                                        return (
                                                            <button
                                                                key={item.id}
                                                                type="button"
                                                                onClick={() => insertBlockAction(item.id)}
                                                                className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 hover:border-bloom-primary/50 hover:bg-bloom-primary/5 transition-all flex items-center gap-2 text-left group"
                                                            >
                                                                <div className="w-7 h-7 rounded-lg bg-bloom-primary/10 text-bloom-primary flex items-center justify-center shrink-0 group-hover:bg-bloom-primary group-hover:text-white transition-colors">
                                                                    <IconComp size={14} />
                                                                </div>
                                                                <span className="text-[11px] font-semibold text-slate-800 dark:text-white group-hover:text-bloom-primary transition-colors truncate">
                                                                    {item.name}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : (
                            /* TAB: OUTLINE (Headings + Media + Charts) */
                            <div className="flex-1 overflow-y-auto p-3 space-y-4 custom-studio-scrollbar">
                                {/* Headings */}
                                <div>
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-500 px-1 mb-2">
                                        Headings ({extractedHeadings.length})
                                    </div>
                                    {extractedHeadings.length === 0 ? (
                                        <p className="text-[11px] text-slate-400 dark:text-gray-500 px-1">
                                            Add H1/H2/H3 headings to see structure.
                                        </p>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {extractedHeadings.map((h) => (
                                                <div
                                                    key={h.id}
                                                    className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-center gap-2"
                                                >
                                                    <span className="text-[10px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-bloom-primary/10 text-bloom-primary shrink-0">
                                                        {h.tag}
                                                    </span>
                                                    <span className="text-xs font-medium truncate text-slate-700 dark:text-gray-200">
                                                        {h.text}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Media Blocks */}
                                <div>
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-500 px-1 mb-2">
                                        Media Blocks ({extractedMedia.length})
                                    </div>
                                    {extractedMedia.length === 0 ? (
                                        <p className="text-[11px] text-slate-400 dark:text-gray-500 px-1">No media blocks inserted yet.</p>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {extractedMedia.map((item) => (
                                                <div key={item.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <span className="px-1.5 py-0.5 rounded bg-bloom-primary/10 text-[9px] font-bold uppercase text-bloom-primary shrink-0">
                                                            {item.type}
                                                        </span>
                                                        <span className="text-xs font-medium truncate text-slate-700 dark:text-gray-200">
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
                                                            className="p-1 text-slate-400 hover:text-bloom-primary transition-colors"
                                                            title="Edit Media"
                                                        >
                                                            <Edit2 size={12} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                const quill = quillRef.current.getEditor();
                                                                quill.deleteText(quill.getIndex(item.blot), 1);
                                                                toast.success('Media removed');
                                                            }}
                                                            className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                                                            title="Delete Media"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {/* Charts */}
                                <div>
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-500 px-1 mb-2">
                                        Interactive Charts ({extractedCharts.length})
                                    </div>
                                    {extractedCharts.length === 0 ? (
                                        <p className="text-[11px] text-slate-400 dark:text-gray-500 px-1">No charts inserted yet.</p>
                                    ) : (
                                        <div className="space-y-1.5">
                                            {extractedCharts.map((item) => (
                                                <div key={item.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <div className="text-xs font-semibold truncate text-slate-800 dark:text-white">{item.data.title || 'Untitled Chart'}</div>
                                                        <div className="text-[9px] text-slate-400 uppercase tracking-wider">{item.data.type} chart</div>
                                                    </div>
                                                    <div className="flex items-center gap-0.5 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleEditChartFromList(item.blot, item.data)}
                                                            className="p-1 text-slate-400 hover:text-bloom-primary transition-colors"
                                                            title="Edit Chart"
                                                        >
                                                            <Edit2 size={12} />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteChartFromList(item.blot)}
                                                            className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                                                            title="Delete Chart"
                                                        >
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </aside>
                )}

                {/* Floating Reopen Left Sidebar */}
                {!previewOnly && !showLeftSidebar && (
                    <button
                        type="button"
                        onClick={() => setShowLeftSidebar(true)}
                        title="Show Left Sidebar"
                        className="absolute left-3 top-3 z-30 p-2 rounded-xl bg-white dark:bg-bloom-dark text-slate-700 dark:text-white border border-slate-200 dark:border-white/15 shadow-lg hover:text-bloom-primary hover:border-bloom-primary transition-all"
                    >
                        <PanelLeftOpen size={16} />
                    </button>
                )}

                {/* ── CENTER: LIVE STUDIO CANVAS ── */}
                <main className={`flex-1 min-h-0 h-full overflow-y-auto overflow-x-hidden flex flex-col items-center relative custom-studio-scrollbar ${
                    previewOnly
                        ? 'p-4 sm:p-8 bg-slate-100 dark:bg-[#050510]'
                        : 'bg-slate-100 dark:bg-black/60 p-4 sm:p-6 pb-32'
                }`}>
                    {/* Canvas Status Bar */}
                    <div className={`shrink-0 mb-3 flex items-center justify-between w-full px-2 text-xs text-slate-500 dark:text-gray-400 ${
                        deviceViewport === 'mobile'
                            ? 'max-w-[390px]'
                            : deviceViewport === 'tablet'
                                ? 'max-w-[768px]'
                                : 'max-w-4xl'
                    }`}>
                        <div className="flex items-center gap-2 truncate">
                            <span className="font-semibold text-slate-700 dark:text-gray-200 truncate">{formData.title || 'Untitled Blog'}</span>
                            <span>·</span>
                            <span>{wordCount} words</span>
                            <span>·</span>
                            <span>{readTime} min read</span>
                        </div>
                        <span className="text-[11px] font-mono uppercase text-bloom-primary shrink-0">
                            {deviceViewport}
                        </span>
                    </div>

                    {/* Framed Canvas */}
                    <div className={`shrink-0 w-full transition-all duration-300 bg-white dark:bg-bloom-dark rounded-2xl border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden ${
                        deviceViewport === 'mobile'
                            ? 'max-w-[390px]'
                            : deviceViewport === 'tablet'
                                ? 'max-w-[768px]'
                                : 'max-w-4xl'
                    }`}>
                        {editMode === 'write' ? (
                            <div className="p-6 sm:p-8 space-y-6">
                                {/* Cover Banner Preview */}
                                <div className="relative group rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-black/40">
                                    <img
                                        src={formData.imageUrl || defaultCover}
                                        alt="Cover"
                                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = defaultCover; }}
                                        className="w-full h-52 sm:h-64 object-cover"
                                    />
                                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 bg-white text-slate-900 rounded-xl text-xs font-bold hover:bg-bloom-primary hover:text-white transition-colors shadow-lg">
                                            <Upload size={14} />
                                            <span>Upload Cover</span>
                                            <input type="file" onChange={handleImageChange} className="hidden" accept=".jpg,.jpeg,.png,.webp,.gif,image/*" />
                                        </label>
                                        <button
                                            type="button"
                                            onClick={() => openMediaModal({ initialTab: 'library', selectionMode: 'url-only' })}
                                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-bloom-primary text-white rounded-xl text-xs font-bold hover:opacity-90 transition-opacity shadow-lg"
                                        >
                                            <ImageIcon size={14} />
                                            <span>Media Library</span>
                                        </button>
                                    </div>
                                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
                                        {formData.category}
                                    </div>
                                </div>

                                {/* Title & Excerpt Section Header with Undo/Redo */}
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">
                                        Headline &amp; Summary
                                    </span>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={handleUndo}
                                            disabled={!canUndo}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/5 disabled:opacity-30 transition-colors"
                                            title="Undo"
                                        >
                                            <Undo size={12} />
                                            <span>Undo</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleRedo}
                                            disabled={!canRedo}
                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/5 disabled:opacity-30 transition-colors"
                                            title="Redo"
                                        >
                                            <Redo size={12} />
                                            <span>Redo</span>
                                        </button>
                                    </div>
                                </div>

                                {/* Title Input */}
                                <textarea
                                    name="title"
                                    value={formData.title}
                                    onChange={handleChange}
                                    rows="2"
                                    className="w-full bg-transparent text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white placeholder-slate-300 dark:placeholder-white/20 focus:outline-none border-none resize-none leading-tight"
                                    placeholder="Enter blog headline..."
                                    required
                                />

                                {/* Excerpt Input */}
                                <textarea
                                    name="excerpt"
                                    value={formData.excerpt}
                                    onChange={handleChange}
                                    rows="2"
                                    className="w-full bg-transparent text-base sm:text-lg text-slate-600 dark:text-bloom-text-muted placeholder-slate-300 dark:placeholder-white/15 focus:outline-none border-none resize-none leading-relaxed"
                                    placeholder="Write a concise excerpt / summary for cards and SEO..."
                                    required
                                />

                                <div className="h-px bg-slate-200 dark:bg-white/10" />

                                {/* Article Content Header with Undo/Redo & Word Actions */}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">
                                        Article Body &amp; Charts
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => wordInputRef.current?.click()}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 hover:bg-emerald-100 transition-colors"
                                        >
                                            <FileUp size={12} />
                                            <span>Import .docx</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleDownloadTemplate}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-gray-300 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-bloom-primary/40 transition-colors"
                                            title="Download Sample Word Template"
                                        >
                                            <FileDown size={12} />
                                            <span>Template</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleUndo}
                                            disabled={!canUndo}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/5 disabled:opacity-30 transition-colors"
                                            title="Undo"
                                        >
                                            <Undo size={12} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleRedo}
                                            disabled={!canRedo}
                                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-white/5 disabled:opacity-30 transition-colors"
                                            title="Redo"
                                        >
                                            <Redo size={12} />
                                        </button>
                                    </div>
                                </div>

                                {/* Rich Text Editor */}
                                <div className="bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden focus-within:border-bloom-primary transition-colors">
                                    <ReactQuill
                                        ref={quillRef}
                                        theme="snow"
                                        value={formData.content}
                                        onChange={(content) => setFormData(prev => ({ ...prev, content }))}
                                        style={{ minHeight: '460px' }}
                                        className="text-slate-900 dark:text-white cms-quill-editor"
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
                            </div>
                        ) : (
                            /* Preview Mode */
                            <div className="p-6 sm:p-10">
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
                                <h1 className="text-3xl md:text-4xl font-bold mb-4 text-slate-900 dark:text-white">{formData.title || 'Untitled'}</h1>
                                <p className="text-slate-600 dark:text-bloom-text-muted mb-3 text-lg">{formData.excerpt}</p>
                                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-bloom-text-muted mb-8">
                                    <span>By {formData.author || 'Admin'}</span>
                                    <span>·</span>
                                    <span>{readTime} min read</span>
                                </div>
                                <div className="h-px bg-slate-200 dark:bg-white/10 mb-8" />
                                <BlogRenderer content={formData.content} />
                            </div>
                        )}
                    </div>
                </main>

                {/* Floating Reopen Right Sidebar */}
                {!previewOnly && !showRightSidebar && (
                    <button
                        type="button"
                        onClick={() => setShowRightSidebar(true)}
                        title="Show Right Sidebar"
                        className="absolute right-3 top-3 z-30 p-2 rounded-xl bg-white dark:bg-bloom-dark text-slate-700 dark:text-white border border-slate-200 dark:border-white/15 shadow-lg hover:text-bloom-primary hover:border-bloom-primary transition-all"
                    >
                        <PanelRightOpen size={16} />
                    </button>
                )}

                {/* ── RIGHT SIDEBAR: POST & SEO SETTINGS ── */}
                {!previewOnly && showRightSidebar && (
                    <aside className="w-80 bg-white dark:bg-bloom-dark border-l border-slate-200 dark:border-white/10 flex flex-col shrink-0 z-10 text-slate-800 dark:text-white">
                        {/* Tabs */}
                        <div className="p-3 border-b border-slate-200 dark:border-white/10 flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setShowRightSidebar(false)}
                                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
                                title="Hide Right Sidebar"
                            >
                                <PanelRightClose size={15} />
                            </button>
                            <button
                                type="button"
                                onClick={() => setRightTab('post')}
                                className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                                    rightTab === 'post'
                                        ? 'bg-bloom-primary text-white shadow-md'
                                        : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5'
                                }`}
                            >
                                <FileText size={13} />
                                <span>Post</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRightTab('seo')}
                                className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                                    rightTab === 'seo'
                                        ? 'bg-bloom-primary text-white shadow-md'
                                        : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5'
                                }`}
                            >
                                <Globe size={13} />
                                <span>SEO & Stats</span>
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-4 space-y-5 custom-studio-scrollbar">
                            {/* Section Undo / Redo Strip */}
                            <div className="flex items-center justify-between bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2">
                                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                                    Settings History
                                </span>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={handleUndo}
                                        disabled={!canUndo}
                                        className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 disabled:opacity-30 transition-colors"
                                        title="Undo"
                                    >
                                        <Undo size={13} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleRedo}
                                        disabled={!canRedo}
                                        className="p-1 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 disabled:opacity-30 transition-colors"
                                        title="Redo"
                                    >
                                        <Redo size={13} />
                                    </button>
                                </div>
                            </div>
                            {rightTab === 'post' ? (
                                <>
                                    {/* Cover Image */}
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400 mb-2 block">Cover Image</label>
                                        <div className="relative group">
                                            <img
                                                src={formData.imageUrl || defaultCover}
                                                alt="Cover"
                                                onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = defaultCover; }}
                                                className="w-full h-36 object-cover rounded-xl border border-slate-200 dark:border-white/10"
                                            />
                                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl flex items-center justify-center gap-2">
                                                <label className="cursor-pointer p-2 bg-white/90 text-slate-900 rounded-lg hover:bg-white transition-colors" title="Upload Image">
                                                    <Upload size={15} />
                                                    <input type="file" onChange={handleImageChange} className="hidden" accept=".jpg,.jpeg,.png,.webp,.gif,image/*" />
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() => openMediaModal({ initialTab: 'library', selectionMode: 'url-only' })}
                                                    className="p-2 bg-bloom-primary text-white rounded-lg hover:opacity-90 transition-opacity"
                                                    title="Choose from Media Library"
                                                >
                                                    <ImageIcon size={15} />
                                                </button>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 mt-2">
                                            <label className="cursor-pointer py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors">
                                                <Upload size={12} />
                                                <span>Upload</span>
                                                <input type="file" onChange={handleImageChange} className="hidden" accept=".jpg,.jpeg,.png,.webp,.gif,image/*" />
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => openMediaModal({ initialTab: 'library', selectionMode: 'url-only' })}
                                                className="py-1.5 px-2.5 rounded-lg bg-bloom-primary/10 hover:bg-bloom-primary/20 border border-bloom-primary/30 text-bloom-primary text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                                            >
                                                <ImageIcon size={12} />
                                                <span>Library</span>
                                            </button>
                                        </div>
                                        {formData.image && <span className="text-[10px] text-bloom-primary mt-1.5 block truncate">{formData.image.name}</span>}
                                        <label className="mt-3 flex items-center gap-2 cursor-pointer select-none text-xs text-slate-600 dark:text-slate-300">
                                            <input
                                                type="checkbox"
                                                checked={formData.showHeroImage !== false}
                                                onChange={(e) => setFormData(prev => ({ ...prev, showHeroImage: e.target.checked }))}
                                                className="w-4 h-4 rounded border-slate-300 dark:border-white/20 text-bloom-primary focus:ring-bloom-primary"
                                            />
                                            <span>Show image in article hero</span>
                                        </label>

                                        {/* Optional Separate Hero Section Image */}
                                        {formData.showHeroImage !== false && (
                                            <div className="mt-4 pt-3 border-t border-slate-200/80 dark:border-white/10">
                                                <div className="flex items-center justify-between mb-2">
                                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400">
                                                        Hero Section Image
                                                    </label>
                                                    {(formData.heroImageUrl || formData.heroImage) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => setFormData(prev => ({ ...prev, heroImage: null, heroImageUrl: '' }))}
                                                            className="text-[10px] font-semibold text-rose-500 hover:underline"
                                                        >
                                                            Use Cover Instead
                                                        </button>
                                                    )}
                                                </div>
                                                <div className="relative group">
                                                    <img
                                                        src={formData.heroImageUrl || formData.imageUrl || defaultCover}
                                                        alt="Hero Preview"
                                                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = defaultCover; }}
                                                        className="w-full h-28 object-cover rounded-xl border border-slate-200 dark:border-white/10"
                                                    />
                                                    {!formData.heroImageUrl && !formData.heroImage && (
                                                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded bg-black/65 text-[10px] text-white">
                                                            Using Cover Image
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="grid grid-cols-2 gap-2 mt-2">
                                                    <label className="cursor-pointer py-1.5 px-2.5 rounded-lg bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors">
                                                        <Upload size={12} />
                                                        <span>Upload Hero</span>
                                                        <input type="file" onChange={handleHeroImageChange} className="hidden" accept=".jpg,.jpeg,.png,.webp,.gif,image/*" />
                                                    </label>
                                                    <button
                                                        type="button"
                                                        onClick={() => openMediaModal({ initialTab: 'library', selectionMode: 'hero-url-only' })}
                                                        className="py-1.5 px-2.5 rounded-lg bg-bloom-primary/10 hover:bg-bloom-primary/20 border border-bloom-primary/30 text-bloom-primary text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                                                    >
                                                        <ImageIcon size={12} />
                                                        <span>Hero Library</span>
                                                    </button>
                                                </div>
                                                {formData.heroImage && <span className="text-[10px] text-bloom-primary mt-1.5 block truncate">{formData.heroImage.name}</span>}
                                            </div>
                                        )}
                                    </div>

                                    <div className="h-px bg-slate-200 dark:bg-white/10" />

                                    {/* Category */}
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400 mb-1.5 block">Category</label>
                                        <select
                                            name="category"
                                            value={formData.category}
                                            onChange={handleChange}
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary"
                                        >
                                            {dynamicCategories.map(cat => (
                                                <option key={cat} value={cat}>{cat}</option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Author */}
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400 mb-1.5 block">Author</label>
                                        <input
                                            type="text"
                                            name="author"
                                            value={formData.author}
                                            onChange={handleChange}
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary"
                                            placeholder="Author name"
                                        />
                                    </div>

                                    {/* Excerpt */}
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400 mb-1.5 block">Excerpt</label>
                                        <textarea
                                            name="excerpt"
                                            value={formData.excerpt}
                                            onChange={handleChange}
                                            rows="3"
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary resize-none"
                                            placeholder="Brief summary of the blog post..."
                                        />
                                    </div>

                                    {/* LinkedIn URL Redirect */}
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400 mb-1.5 block">LinkedIn URL (Optional)</label>
                                        <input
                                            type="url"
                                            name="linkedInUrl"
                                            value={formData.linkedInUrl}
                                            onChange={handleChange}
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary"
                                            placeholder="https://linkedin.com/pulse/..."
                                        />
                                        <p className="text-[10px] text-slate-400 dark:text-gray-500 mt-1 leading-tight">
                                            If set, clicking this blog redirects to LinkedIn instead of opening the internal page.
                                        </p>
                                    </div>

                                    <div className="h-px bg-slate-200 dark:bg-white/10" />

                                    {/* Social Preview Summary (og:description) */}
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400 mb-1.5 block">
                                            Social Summary (Link Preview)
                                        </label>
                                        <textarea
                                            name="socialDescription"
                                            value={formData.socialDescription}
                                            onChange={handleChange}
                                            rows="2"
                                            maxLength={160}
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary resize-none"
                                            placeholder="Short 1-2 line preview shown on LinkedIn / X link cards (defaults to Excerpt)..."
                                        />
                                    </div>

                                    {/* LinkedIn Auto-Post Caption */}
                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400">
                                                LinkedIn Auto-Post Caption
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    const clean = (s = '') => s.replace(/[—–]/g, ', ').trim();
                                                    const hook = clean(formData.title || 'New Real Estate Insight');
                                                    const summary = clean(formData.socialDescription || formData.excerpt || '');
                                                    const tags = (formData.keywords || '')
                                                        .split(',')
                                                        .map((k) => k.trim().replace(/[^a-zA-Z0-9]/g, ''))
                                                        .filter(Boolean)
                                                        .slice(0, 4)
                                                        .map((k) => `#${k}`);
                                                    const allTags = Array.from(new Set(['#CommercialRealEstate', '#OffshoreMinds', ...tags])).join(' ');
                                                    const url = `https://offshoreminds.com/blogs/${previewSlug}`;
                                                    const generated = [
                                                        hook,
                                                        '',
                                                        summary ? `Key takeaway: ${summary}` : 'Key takeaways inside:',
                                                        '',
                                                        `Read the full article: ${url}`,
                                                        '',
                                                        allTags,
                                                    ].join('\n');
                                                    setFormData((prev) => ({ ...prev, linkedinCaption: generated }));
                                                }}
                                                className="text-[10px] font-bold text-bloom-primary hover:underline"
                                            >
                                                Auto-Generate
                                            </button>
                                        </div>
                                        <textarea
                                            name="linkedinCaption"
                                            value={formData.linkedinCaption}
                                            onChange={handleChange}
                                            rows="5"
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary resize-y"
                                            placeholder="Hook line, 3-4 short takeaways, link prompt, and #hashtags for LinkedIn RSS auto-posting..."
                                        />
                                        <p className="text-[10px] text-slate-400 dark:text-gray-500 mt-1 leading-tight">
                                            Used by your RSS auto-poster (/rss.xml). Long dashes are automatically swapped for commas.
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {/* Slug Preview */}
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400 mb-1.5 block">URL Slug</label>
                                        <div className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 text-xs font-mono text-bloom-primary truncate">
                                            /blogs/{previewSlug}
                                        </div>
                                    </div>

                                    {/* Keywords */}
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400 mb-1.5 block">Keywords (Comma separated)</label>
                                        <input
                                            type="text"
                                            name="keywords"
                                            value={formData.keywords}
                                            onChange={handleChange}
                                            className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary"
                                            placeholder="AI, Real Estate, Technology"
                                        />
                                        {formData.keywords && (
                                            <div className="flex flex-wrap gap-1.5 mt-2">
                                                {formData.keywords.split(',').map((k, i) => k.trim() && (
                                                    <span key={i} className="px-2 py-0.5 rounded-full bg-bloom-primary/10 text-bloom-primary text-[10px] font-semibold">
                                                        #{k.trim()}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="h-px bg-slate-200 dark:bg-white/10" />

                                    {/* Stats */}
                                    <div>
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-400 mb-2 block">Document Stats</label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <div className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-xl p-3 text-center">
                                                <div className="text-base font-bold text-slate-900 dark:text-white">{wordCount}</div>
                                                <div className="text-[9px] text-slate-400 uppercase tracking-widest">Words</div>
                                            </div>
                                            <div className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-xl p-3 text-center">
                                                <div className="text-base font-bold text-slate-900 dark:text-white">{readTime} min</div>
                                                <div className="text-[9px] text-slate-400 uppercase tracking-widest">Read Time</div>
                                            </div>
                                            <div className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-xl p-3 text-center">
                                                <div className="text-base font-bold text-slate-900 dark:text-white">{extractedMedia.length}</div>
                                                <div className="text-[9px] text-slate-400 uppercase tracking-widest">Media</div>
                                            </div>
                                            <div className="bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-xl p-3 text-center">
                                                <div className="text-base font-bold text-slate-900 dark:text-white">{extractedCharts.length}</div>
                                                <div className="text-[9px] text-slate-400 uppercase tracking-widest">Charts</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="h-px bg-slate-200 dark:bg-white/10" />

                                    {/* Danger Zone */}
                                    <div className="space-y-2">
                                        <label className="text-[11px] font-bold uppercase tracking-wider text-rose-500 block">Danger Zone</label>
                                        <button
                                            type="button"
                                            onClick={handleClearAll}
                                            className="w-full py-2 rounded-xl bg-slate-100 dark:bg-white/5 hover:bg-rose-500/10 text-slate-600 dark:text-gray-300 hover:text-rose-500 border border-slate-200 dark:border-white/10 text-xs font-semibold transition-all"
                                        >
                                            Clear Content Body
                                        </button>
                                        {existingBlog && (
                                            <button
                                                type="button"
                                                onClick={handleDeleteBlog}
                                                disabled={loading}
                                                className="w-full bg-rose-500/10 text-rose-500 border border-rose-500/20 font-semibold py-2.5 rounded-xl hover:bg-rose-500 hover:text-white transition-all text-xs flex items-center justify-center gap-1.5"
                                            >
                                                <Trash2 size={13} />
                                                Delete Entire Blog Post
                                            </button>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </aside>
                )}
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
