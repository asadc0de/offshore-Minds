import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'react-hot-toast';
import { db } from '../../firebase';
import {
  collection, addDoc, doc, updateDoc, serverTimestamp
} from 'firebase/firestore';
import { generateSlug } from '../../utils/slug';
import { BLOCK_DEFINITIONS, createDefaultBlock } from '../cms/blockTypes';
import BlockRenderer from '../cms/BlockRenderer';
import BlockItemsEditor from '../cms/BlockItemsEditor';
import { DESIGN_VARIANTS_BY_TYPE } from '../cms/designVariants';
import { renderIcon } from '../cms/blockIcons';
import { savePage, getPageUrl, getAllPages } from '../../utils/pageStorage';
import { servicesData } from '../../data/services';
import ThemeToggle from '../common/ThemeToggle';
import EventManagerModal from './EventManagerModal';
import {
  ArrowLeft, Save, Eye, Settings, Plus, Sparkles, Smartphone,
  Monitor, Tablet, Check, X, ExternalLink, Layers, Globe, Shield,
  RefreshCw, LayoutTemplate, Search, Trash2, Copy, MoveUp, MoveDown,
  ChevronDown, ChevronUp, Undo, Redo, ZoomIn, ZoomOut, CheckCircle,
  HelpCircle, MessageSquare, Rocket, Code, Play, Phone, Building2,
  FileText, ArrowRight, Minus, EyeOff, Sliders,
  PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, GripVertical,
  AlignStartVertical, AlignCenterVertical, AlignEndVertical,
  AlignStartHorizontal, AlignCenterHorizontal, AlignEndHorizontal,
  AlignJustify, MoveHorizontal,
  Type, Image, Link, Video, AlignLeft, AlignCenter, AlignRight,
  Badge, Captions, ScanText, MousePointerClick, Hash, Maximize2,
  BoxSelect, Group, Ungroup, MoreHorizontal
} from 'lucide-react';

const PageBuilder = ({ existingPage = null, onClose = null }) => {
  const [loading, setLoading] = useState(false);
  const [leftTab, setLeftTab] = useState('blocks'); // 'blocks' | 'outline'
  const [rightTab, setRightTab] = useState('element'); // 'element' | 'page'
  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [leftSidebarWidth, setLeftSidebarWidth] = useState(300);
  const [rightSidebarWidth, setRightSidebarWidth] = useState(360);
  const [resizingSide, setResizingSide] = useState(null); // 'left' | 'right' | null

  // Block drag-to-reorder state
  const [dragOverIdx, setDragOverIdx] = useState(null);

  // Block width-resize state: { blockId, startX, startWidth }
  const [blockResizing, setBlockResizing] = useState(null);
  const canvasRef = useRef(null);

  // Multi-select state
  const [selectedBlockIds, setSelectedBlockIds] = useState(new Set());
  // Rubber-band (drag-select) state
  const [rubberBand, setRubberBand] = useState(null); // { x, y, w, h, startX, startY }
  // Right-click context menu
  const [contextMenu, setContextMenu] = useState(null); // { x, y }

  const [searchQuery, setSearchQuery] = useState('');
  const [deviceViewport, setDeviceViewport] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [zoomLevel, setZoomLevel] = useState(100); // 75, 100, 125
  const [selectedBlockId, setSelectedBlockId] = useState(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showEventManagerModal, setShowEventManagerModal] = useState(false);
  const [showNavManageModal, setShowNavManageModal] = useState(false);
  const [navPages, setNavPages] = useState([]);
  const [navLoading, setNavLoading] = useState(false);

  const openNavManager = async () => {
    setShowNavManageModal(true);
    setNavLoading(true);
    try {
      const list = await getAllPages();
      setNavPages(list || []);
    } catch (_) {
      setNavPages([]);
    } finally {
      setNavLoading(false);
    }
  };

  const handleToggleNavPresence = async (pageId, currentVal) => {
    try {
      await updateDoc(doc(db, 'pages', pageId), {
        includeInNav: !currentVal,
        updatedAt: serverTimestamp()
      });
      setNavPages((prev) => prev.map((p) => (p.id === pageId ? { ...p, includeInNav: !currentVal } : p)));
      if (pageData?.id === pageId) {
        setPageData((prev) => ({ ...prev, includeInNav: !currentVal }));
      }
      toast.success('Navigation updated!');
    } catch (err) {
      toast.error('Failed to update navigation.');
    }
  };
  const [previewOnly, setPreviewOnly] = useState(false);
  const [motionActive, setMotionActive] = useState(true);

  // Undo / Redo history
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Page level metadata state
  const [pageData, setPageData] = useState({
    title: existingPage?.title || 'New Real Estate Advisory Service',
    slug: existingPage?.slug || 'new-advisory-service',
    urlPrefix: existingPage?.urlPrefix !== undefined ? existingPage.urlPrefix : 'services/',
    status: existingPage?.status || 'published', // 'published' | 'draft'
    category: existingPage?.category || 'Services',
    includeInNav: existingPage?.includeInNav !== undefined ? existingPage.includeInNav : true,
    pageTheme: existingPage?.pageTheme || 'dark',
    seoTitle: existingPage?.seoTitle || '',
    seoDescription: existingPage?.seoDescription || '',
    seoKeywords: existingPage?.seoKeywords ? (Array.isArray(existingPage.seoKeywords) ? existingPage.seoKeywords.join(', ') : existingPage.seoKeywords) : '',
    ogImage: existingPage?.ogImage || '',
    blocks: existingPage?.blocks || []
  });

  // Initialize canvas with default blocks if empty
  useEffect(() => {
    if (!existingPage && (!pageData.blocks || pageData.blocks.length === 0)) {
      const defaultBlocks = [
        createDefaultBlock('hero'),
        createDefaultBlock('featureGrid'),
        createDefaultBlock('stats'),
        createDefaultBlock('cta')
      ];
      setPageData(prev => ({ ...prev, blocks: defaultBlocks }));
      setSelectedBlockId(defaultBlocks[0].id);
    } else if (pageData.blocks && pageData.blocks.length > 0 && !selectedBlockId) {
      setSelectedBlockId(pageData.blocks[0].id);
    }
  }, [existingPage]);

  // Sidebar drag-resize listeners
  useEffect(() => {
    if (!resizingSide) return;

    const handleMouseMove = (e) => {
      if (resizingSide === 'left') {
        const nextWidth = Math.min(520, Math.max(220, e.clientX));
        setLeftSidebarWidth(nextWidth);
      } else if (resizingSide === 'right') {
        const nextWidth = Math.min(600, Math.max(260, window.innerWidth - e.clientX));
        setRightSidebarWidth(nextWidth);
      }
    };

    const handleMouseUp = () => {
      setResizingSide(null);
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizingSide]);

  // Block width-resize mouse listeners
  useEffect(() => {
    if (!blockResizing) return;

    const handleMouseMove = (e) => {
      const delta = e.clientX - blockResizing.startX;
      const canvasWidth = canvasRef.current?.offsetWidth || 960;
      const newPct = Math.round(
        Math.min(100, Math.max(10, blockResizing.startWidth + (delta / canvasWidth) * 100))
      );
      setPageData(prev => ({
        ...prev,
        blocks: prev.blocks.map(b =>
          b.id === blockResizing.blockId
            ? { ...b, widthPct: newPct, inline: newPct < 100 }
            : b
        )
      }));
    };

    const handleMouseUp = () => setBlockResizing(null);

    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [blockResizing]);

  // Drag-reorder helpers
  const handleDragStart = (e, idx) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  };
  const handleDragOver = (e, idx) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIdx(idx);
  };
  const handleDrop = (e, dropIdx) => {
    e.preventDefault();
    const dragIdx = Number(e.dataTransfer.getData('text/plain'));
    if (dragIdx === dropIdx) { setDragOverIdx(null); return; }
    setPageData(prev => {
      const list = [...prev.blocks];
      const [moved] = list.splice(dragIdx, 1);
      list.splice(dropIdx, 0, moved);
      pushHistory(list);
      return { ...prev, blocks: list };
    });
    setDragOverIdx(null);
  };
  const handleDragEnd = () => setDragOverIdx(null);

  // ── Rubber-band canvas drag-select ─────────────────────────────────────────
  const handleCanvasMouseDown = (e) => {
    // Only start rubber-band on the canvas background (not on a block)
    if (e.target !== canvasRef.current && !e.target.closest('[data-canvas-bg]')) return;
    if (e.button !== 0) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;
    setRubberBand({ startX, startY, x: startX, y: startY, w: 0, h: 0 });
    setSelectedBlockIds(new Set());
  };
  const handleCanvasMouseMove = (e) => {
    if (!rubberBand) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const curX = e.clientX - rect.left;
    const curY = e.clientY - rect.top;
    const x = Math.min(curX, rubberBand.startX);
    const y = Math.min(curY, rubberBand.startY);
    const w = Math.abs(curX - rubberBand.startX);
    const h = Math.abs(curY - rubberBand.startY);
    setRubberBand(prev => ({ ...prev, x, y, w, h }));
    // Find blocks whose wrappers intersect the rubber-band
    const newSel = new Set();
    pageData.blocks.forEach((block) => {
      const el = document.getElementById(`block-wrapper-${block.id}`);
      if (!el) return;
      const br = el.getBoundingClientRect();
      const bx = br.left - rect.left, by = br.top - rect.top;
      if (bx < x + w && bx + br.width > x && by < y + h && by + br.height > y) {
        newSel.add(block.id);
      }
    });
    setSelectedBlockIds(newSel);
  };
  const handleCanvasMouseUp = () => setRubberBand(null);

  // Ctrl+click to toggle multi-select
  const handleBlockClick = (e, block) => {
    if (e.ctrlKey || e.metaKey) {
      e.stopPropagation();
      setSelectedBlockIds(prev => {
        const next = new Set(prev);
        next.has(block.id) ? next.delete(block.id) : next.add(block.id);
        return next;
      });
    } else {
      setSelectedBlockIds(new Set());
      handleSelectBlock(block);
    }
  };

  // Right-click context menu
  const handleCanvasContextMenu = (e) => {
    if (selectedBlockIds.size < 1) return;
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY });
  };
  const closeContextMenu = () => setContextMenu(null);

  // Group selected blocks into a container
  const handleGroupIntoContainer = () => {
    if (selectedBlockIds.size < 1) return;
    const orderedChildren = pageData.blocks
      .filter(b => selectedBlockIds.has(b.id))
      .map((block) => {
        const el = document.getElementById(`block-wrapper-${block.id}`);
        const rect = el?.getBoundingClientRect();
        const scale = zoomLevel / 100;
        return {
          ...block,
          layoutSnapshot: {
            widthPct: block.widthPct ?? 100,
            widthPx: rect ? Math.round(rect.width / scale) : null,
            heightPx: rect ? Math.round(rect.height / scale) : null,
            justifyContent: block.justifyContent || 'flex-start',
            alignItems: block.alignItems || 'flex-start',
            gap: block.gap || 0,
            inline: Boolean(block.inline)
          }
        };
      });
    const firstIdx = pageData.blocks.findIndex(b => selectedBlockIds.has(b.id));
    const container = {
      id: `block-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      type: 'container',
      name: 'Container',
      category: 'LAYOUT',
      widthPct: 100,
      justifyContent: 'flex-start',
      alignItems: 'flex-start',
      gap: 0,
      children: orderedChildren,
      data: {}
    };
    setPageData(prev => {
      const list = prev.blocks.filter(b => !selectedBlockIds.has(b.id));
      list.splice(firstIdx, 0, container);
      pushHistory(list);
      return { ...prev, blocks: list };
    });
    setSelectedBlockIds(new Set());
    setSelectedBlockId(container.id);
    closeContextMenu();
    toast.success('Blocks grouped into Container');
  };

  // Ungroup container
  const handleUngroup = (containerId) => {
    setPageData(prev => {
      const idx = prev.blocks.findIndex(b => b.id === containerId);
      if (idx === -1) return prev;
      const container = prev.blocks[idx];
      const list = [...prev.blocks];
      list.splice(idx, 1, ...(container.children || []));
      pushHistory(list);
      return { ...prev, blocks: list };
    });
    closeContextMenu();
    toast.success('Container ungrouped');
  };

  // Push to history
  const pushHistory = (newBlocks) => {
    setHistory(prev => {
      const sliced = prev.slice(0, historyIndex + 1);
      return [...sliced, newBlocks];
    });
    setHistoryIndex(prev => prev + 1);
  };

  const scrollToBlock = (blockId) => {
    setTimeout(() => {
      const el = document.getElementById(`block-wrapper-${blockId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevBlocks = history[historyIndex - 1];
      setPageData(prev => ({ ...prev, blocks: prevBlocks }));
      setHistoryIndex(prev => prev - 1);
      toast.success('Undo action applied');
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextBlocks = history[historyIndex + 1];
      setPageData(prev => ({ ...prev, blocks: nextBlocks }));
      setHistoryIndex(prev => prev + 1);
      toast.success('Redo action applied');
    }
  };

  // Block management
  const handleSelectBlock = (block) => {
    setSelectedBlockId(block.id);
    setRightTab('element');
  };

  const handleAddGridCard = (blockId) => {
    setPageData(prev => ({
      ...prev,
      blocks: prev.blocks.map(block => block.id === blockId
        ? {
            ...block,
            data: {
              ...block.data,
              items: [
                ...(block.data.items || []),
                {
                  id: `card-${Date.now()}`,
                  icon: 'Sparkles',
                  badge: '',
                  title: 'New Card',
                  description: 'Add card content here.',
                  linkText: '',
                  linkUrl: ''
                }
              ]
            }
          }
        : block)
    }));
  };

  const handleAddColumnItem = (blockId, columnIndex) => {
    const newChild = createDefaultBlock('text');
    setPageData(prev => ({
      ...prev,
      blocks: prev.blocks.map(block => {
        if (block.id !== blockId) return block;
        const columns = (block.data.columns || [
          { id: 'column-1', children: [] },
          { id: 'column-2', children: [] }
        ]).map((column, idx) => idx === columnIndex
          ? { ...column, children: [...(column.children || []), newChild] }
          : column);
        return { ...block, data: { ...block.data, columns } };
      })
    }));
  };

  const handleAddColumn = (blockId) => {
    setPageData(prev => ({
      ...prev,
      blocks: prev.blocks.map(block => block.id === blockId
        ? {
            ...block,
            data: {
              ...block.data,
              columns: [
                ...(block.data.columns || []),
                { id: `column-${Date.now()}`, children: [] }
              ]
            }
          }
        : block)
    }));
  };

  const handleAddBlock = (type, insertIndex = null) => {
    const newBlock = createDefaultBlock(type);
    setPageData(prev => {
      const list = [...prev.blocks];
      if (insertIndex !== null) {
        list.splice(insertIndex + 1, 0, newBlock);
      } else {
        list.push(newBlock);
      }
      pushHistory(list);
      return { ...prev, blocks: list };
    });
    setSelectedBlockId(newBlock.id);
    setRightTab('element');
    scrollToBlock(newBlock.id);
    toast.success(`Added ${newBlock.name}`);
  };

  const handleUpdateBlockData = (blockId, field, value) => {
    setPageData(prev => {
      const updated = prev.blocks.map(b => {
        if (b.id === blockId) {
          return {
            ...b,
            data: {
              ...b.data,
              [field]: value
            }
          };
        }
        return b;
      });
      return { ...prev, blocks: updated };
    });
  };

  const handleMoveUp = (index) => {
    if (index === 0) return;
    setPageData(prev => {
      const list = [...prev.blocks];
      const temp = list[index - 1];
      list[index - 1] = list[index];
      list[index] = temp;
      pushHistory(list);
      return { ...prev, blocks: list };
    });
  };

  const handleMoveDown = (index) => {
    if (index === pageData.blocks.length - 1) return;
    setPageData(prev => {
      const list = [...prev.blocks];
      const temp = list[index + 1];
      list[index + 1] = list[index];
      list[index] = temp;
      pushHistory(list);
      return { ...prev, blocks: list };
    });
  };

  const handleDuplicate = (index) => {
    setPageData(prev => {
      const target = prev.blocks[index];
      const clone = {
        ...JSON.parse(JSON.stringify(target)),
        id: `block-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        name: `${target.name} (Copy)`
      };
      const list = [...prev.blocks];
      list.splice(index + 1, 0, clone);
      pushHistory(list);
      return { ...prev, blocks: list };
    });
    toast.success('Section duplicated');
  };

  const handleDeleteBlock = (index) => {
    if (window.confirm('Delete this section from the canvas?')) {
      setPageData(prev => {
        const list = prev.blocks.filter((_, i) => i !== index);
        pushHistory(list);
        return { ...prev, blocks: list };
      });
      setSelectedBlockId(null);
      toast.success('Section deleted');
    }
  };

  // Save / Publish
  const handleSave = async (targetStatus = null) => {
    const finalStatus = targetStatus || pageData.status;

    if (!pageData.title.trim()) {
      toast.error('Please enter a Page Title.');
      return;
    }
    const cleanSlug = generateSlug(pageData.slug || pageData.title);
    if (!cleanSlug) {
      toast.error('Please specify a valid URL slug.');
      return;
    }

    setLoading(true);
    try {
      const keywordsArray = pageData.seoKeywords
        ? (Array.isArray(pageData.seoKeywords) ? pageData.seoKeywords : pageData.seoKeywords.split(',').map(k => k.trim()).filter(Boolean))
        : [];

      const payload = {
        title: pageData.title.trim(),
        slug: cleanSlug,
        status: finalStatus,
        category: pageData.category || 'Services',
        includeInNav: Boolean(pageData.includeInNav),
        seoTitle: pageData.seoTitle.trim() || pageData.title.trim(),
        seoDescription: pageData.seoDescription.trim(),
        seoKeywords: keywordsArray,
        ogImage: pageData.ogImage.trim(),
        blocks: pageData.blocks || []
      };

      const result = await savePage(payload, existingPage?.id);
      if (result.isCloudSynced) {
        toast.success(`Page published & cloud synced (${finalStatus})!`);
      } else {
        toast.success(`Page saved & published!`);
      }

      if (onClose) onClose();
    } catch (err) {
      console.error('Error saving CMS page:', err);
      toast.error(`Save failed: ${err.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // Filtered blocks for left sidebar
  const filteredBlocks = BLOCK_DEFINITIONS.filter(b =>
    b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    b.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedBlock = pageData.blocks.find(b => b.id === selectedBlockId);
  const selectedIndex = pageData.blocks.findIndex(b => b.id === selectedBlockId);

  return (
    <div className="fixed inset-0 z-50 bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-white font-sans flex flex-col overflow-hidden select-none">
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* TOP STUDIO TOOLBAR (Matching Image 3) */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <header className="h-16 bg-white dark:bg-bloom-dark border-b border-slate-200 dark:border-white/10 px-4 flex items-center justify-between text-slate-800 dark:text-white shrink-0 z-20 shadow-sm">
        {/* Left: Back & Page Title / Slug */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Pages</span>
          </button>

          <div className="h-6 w-[1px] bg-slate-200 dark:bg-white/10 hidden sm:block"></div>

          <div>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                pageData.status === 'published'
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30'
              }`}>
                {pageData.status}
              </span>
              <span className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[180px] sm:max-w-xs">
                {pageData.title}
              </span>
            </div>
            <div className="text-[11px] text-bloom-primary font-mono font-medium flex items-center gap-1.5">
              <span>{getPageUrl(pageData)}</span>
              <a
                href={getPageUrl(pageData)}
                target="_blank"
                rel="noreferrer"
                className="text-slate-400 hover:text-bloom-primary transition-colors"
                title="Open live URL in new tab"
              >
                <ExternalLink size={11} />
              </a>
            </div>
          </div>
        </div>

        {/* Center: Viewport & Canvas Controls */}
        <div className="hidden lg:flex items-center gap-3">
          {/* Responsive device buttons */}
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

          {/* Motion Status */}
          <button
            type="button"
            onClick={() => setMotionActive(!motionActive)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 border ${
              motionActive
                ? 'bg-bloom-primary/10 text-bloom-primary border-bloom-primary/30'
                : 'bg-slate-100 dark:bg-white/5 text-slate-500 border-slate-200 dark:border-white/10'
            }`}
          >
            <Sparkles size={13} />
            <span>{motionActive ? 'Motion Active' : 'Motion Paused'}</span>
          </button>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2">
          {/* Sidebar Visibility Toggles */}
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
                title={showLeftSidebar ? 'Hide Left Sidebar (Tools)' : 'Show Left Sidebar (Tools)'}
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
                title={showRightSidebar ? 'Hide Right Sidebar (Content)' : 'Show Right Sidebar (Content)'}
              >
                {showRightSidebar ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
              </button>
            </div>
          )}

          {/* Undo / Redo */}
          <div className="hidden sm:flex items-center gap-1 mr-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
              title="Undo"
            >
              <Undo size={15} />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-30 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
              title="Redo"
            >
              <Redo size={15} />
            </button>
          </div>

          {/* Theme Toggle (Light / Dark) */}
          <ThemeToggle className="!p-1.5 !rounded-xl" />

          <button
            type="button"
            onClick={() => handleSave('draft')}
            disabled={loading}
            className="px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-gray-200 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 rounded-xl transition-all"
          >
            Save Draft
          </button>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="px-3 py-2 text-xs font-bold text-slate-700 dark:text-gray-200 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 rounded-xl transition-all flex items-center gap-1.5"
            title="SEO & Page Settings"
          >
            <Settings size={14} />
            <span className="hidden sm:inline">Settings</span>
          </button>

          <button
            type="button"
            onClick={openNavManager}
            className="px-3 py-2 text-xs font-bold text-slate-700 dark:text-gray-200 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 rounded-xl transition-all flex items-center gap-1.5"
            title="Manage Navbar Navigation Dropdown"
          >
            <Globe size={14} />
            <span className="hidden sm:inline">Navigation</span>
          </button>

          <button
            type="button"
            onClick={() => setShowEventManagerModal(true)}
            className="px-3 py-2 text-xs font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-xl transition-all flex items-center gap-1.5"
            title="Manage Site-Wide Events, Offers, Holiday Banners & Popups"
          >
            <Sparkles size={14} className="text-amber-500" />
            <span className="hidden md:inline">Events & Popups</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewOnly(!previewOnly)}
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
            onClick={() => handleSave('published')}
            className="px-5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-bloom-primary to-bloom-blue hover:shadow-lg hover:shadow-bloom-primary/25 rounded-xl transition-all flex items-center gap-1.5 hover:scale-105 active:scale-95 disabled:opacity-50"
          >
            <Save size={15} />
            <span>{loading ? 'Publishing...' : 'Publish Page'}</span>
          </button>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3-COLUMN STUDIO LAYOUT */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* ── LEFT SIDEBAR: BLOCKS LIBRARY & OUTLINE ─────────────────────── */}
        {!previewOnly && showLeftSidebar && (
          <>
            <aside
              style={{ width: `${leftSidebarWidth}px` }}
              className="bg-white dark:bg-bloom-dark border-r border-slate-200 dark:border-white/10 flex flex-col shrink-0 z-10 text-slate-800 dark:text-white"
            >
              {/* Sidebar Tabs & Hide Icon */}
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
                  <span>Outline ({pageData.blocks.length})</span>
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

            {/* TAB: BLOCKS */}
            {leftTab === 'blocks' ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* Search Input */}
                <div className="p-3 border-b border-slate-200 dark:border-white/10">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search blocks (e.g. Button, Text...)"
                      className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-bloom-primary"
                    />
                  </div>
                </div>

                {/* Blocks List Grouped by Category */}
                <div className="flex-1 overflow-y-auto p-3 space-y-5">
                  {['BASICS', 'SECTIONS', 'ADVANCED'].map((category) => {
                    const catBlocks = filteredBlocks.filter(b => b.category === category);
                    if (catBlocks.length === 0) return null;
                    return (
                      <div key={category}>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-gray-500 px-2 mb-2">
                          {category}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {catBlocks.map((b) => {
                            const toolIconMap = {
                              heading: 'Type',
                              text: 'FileText',
                              bulletList: 'CheckCircle',
                              image: 'Image',
                              button: 'MousePointerClick',
                              divider: 'Minus',
                              spacer: 'MoveVertical',
                              hero: 'Sparkles',
                              featureGrid: 'LayoutGrid',
                              photoGallery: 'Image',
                              faq: 'HelpCircle',
                              cta: 'Rocket',
                              partners: 'Building2',
                              stats: 'BarChart2',
                              benefits: 'Award',
                              processSteps: 'Target',
                              testimonial: 'MessageSquare',
                              contactForm: 'Phone',
                              quote: 'Quote',
                              contentMedia: 'Columns2',
                              comparison: 'Shield',
                              videoPlayer: 'Play',
                              calendly: 'Calendar',
                              notice: 'Megaphone',
                              promoEvent: 'Calendar',
                              embed: 'Code'
                            };
                            const iconName = toolIconMap[b.type] || b.icon || 'Sparkles';
                            return (
                              <div
                                key={b.type}
                                onClick={() => handleAddBlock(b.type, selectedIndex !== -1 ? selectedIndex : null)}
                                className="px-2.5 py-2 bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.08] border border-slate-200 dark:border-white/10 hover:border-bloom-primary/50 rounded-xl cursor-pointer transition-all duration-200 group flex items-center gap-2"
                              >
                                <div className="w-6 h-6 rounded-lg bg-bloom-primary/10 text-bloom-primary group-hover:bg-bloom-primary group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                                  {renderIcon(iconName, "w-3.5 h-3.5")}
                                </div>
                                <span className="text-[11px] font-semibold text-slate-800 dark:text-white group-hover:text-bloom-primary transition-colors truncate">
                                  {b.name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* TAB: OUTLINE */
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                <p className="text-[11px] text-slate-400 px-1 mb-2">
                  Page Section Structure: Drag or re-order sections.
                </p>
                {pageData.blocks.map((b, idx) => {
                  const isSelected = b.id === selectedBlockId;
                  return (
                    <div
                      key={b.id || idx}
                      onClick={() => {
                        handleSelectBlock(b);
                        scrollToBlock(b.id);
                      }}
                      className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                        isSelected
                          ? 'bg-bloom-primary/10 border-bloom-primary text-bloom-primary dark:text-white'
                          : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/10 text-slate-700 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate pr-2">
                        <span className="w-6 h-6 rounded-lg bg-bloom-primary/10 text-bloom-primary flex items-center justify-center shrink-0">
                          {renderIcon(b.icon || (b.type === 'container' ? 'Layers' : 'Sparkles'), 'w-3.5 h-3.5')}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 font-bold">#{idx + 1}</span>
                        <span className="text-xs font-bold truncate">{b.name || b.type}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleMoveUp(idx); }}
                          disabled={idx === 0}
                          className="p-1 hover:text-bloom-primary disabled:opacity-20"
                        >
                          <MoveUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleMoveDown(idx); }}
                          disabled={idx === pageData.blocks.length - 1}
                          className="p-1 hover:text-bloom-primary disabled:opacity-20"
                        >
                          <MoveDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDeleteBlock(idx); }}
                          className="p-1 text-rose-500 hover:text-rose-600"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            </aside>
          </>
        )}

        {/* Floating Reopen Left Sidebar Button when Hidden */}
        {!previewOnly && !showLeftSidebar && (
          <button
            type="button"
            onClick={() => setShowLeftSidebar(true)}
            title="Show Left Sidebar (Tools)"
            className="absolute left-3 top-3 z-30 p-2 rounded-xl bg-white dark:bg-bloom-dark text-slate-700 dark:text-white border border-slate-200 dark:border-white/15 shadow-lg hover:text-bloom-primary hover:border-bloom-primary transition-all flex items-center gap-1.5 text-xs font-bold"
          >
            <PanelLeftOpen size={16} />
          </button>
        )}

        {/* ── CENTER: INTERACTIVE LIVE CANVAS ─────────────────────────────── */}
        <main className={`flex-1 min-h-0 h-full overflow-y-auto overflow-x-hidden flex flex-col items-center relative custom-studio-scrollbar ${
          previewOnly
            ? 'p-0 bg-white dark:bg-bloom-dark w-full'
            : 'bg-slate-100 dark:bg-black/60 p-4 sm:p-6 pb-48'
        }`}>
          {/* Canvas Top Status Bar */}
          {!previewOnly && (
            <div className={`shrink-0 mb-4 flex items-center justify-between w-full px-2 text-xs text-slate-500 dark:text-gray-400 ${
              deviceViewport === 'mobile'
                ? 'max-w-[375px]'
                : deviceViewport === 'tablet'
                  ? 'max-w-[768px]'
                  : 'max-w-7xl'
            }`}>
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-700 dark:text-gray-300">{pageData.title}</span>
                <span>•</span>
                <span className="font-mono text-bloom-primary font-bold">{pageData.blocks.length} Sections</span>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <span>Zoom: {zoomLevel}%</span>
                <button
                  type="button"
                  onClick={() => setZoomLevel(prev => Math.max(50, prev - 15))}
                  className="p-1 hover:text-slate-800 dark:hover:text-white"
                  title="Zoom Out"
                >
                  <ZoomOut size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel(100)}
                  className="p-1 hover:text-slate-800 dark:hover:text-white text-[10px]"
                  title="Reset Zoom"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setZoomLevel(prev => Math.min(125, prev + 15))}
                  className="p-1 hover:text-slate-800 dark:hover:text-white"
                  title="Zoom In"
                >
                  <ZoomIn size={13} />
                </button>
              </div>
            </div>
          )}

          {/* Canvas Container with Device Dimensions */}
          <div
            ref={canvasRef}
            style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onContextMenu={handleCanvasContextMenu}
            className={`shrink-0 transition-all duration-300 overflow-hidden bg-white dark:bg-bloom-dark ${
              previewOnly
                ? deviceViewport === 'mobile'
                  ? 'w-[375px] min-h-screen my-6 shadow-2xl border border-slate-300 dark:border-white/10 rounded-2xl'
                  : deviceViewport === 'tablet'
                    ? 'w-[768px] min-h-screen my-6 shadow-2xl border border-slate-300 dark:border-white/10 rounded-2xl'
                    : 'w-full min-h-screen shadow-none border-none rounded-none'
                : deviceViewport === 'mobile'
                  ? 'w-[375px] min-h-[667px] shadow-2xl border border-slate-300 dark:border-white/10 rounded-2xl'
                  : deviceViewport === 'tablet'
                    ? 'w-[768px] min-h-[900px] shadow-2xl border border-slate-300 dark:border-white/10 rounded-2xl'
                    : 'w-full max-w-7xl shadow-2xl border border-slate-300 dark:border-white/10 rounded-xl'
            }`}
          >
            {pageData.blocks && pageData.blocks.length > 0 ? (
              <div className="flex flex-wrap items-start">
                {pageData.blocks.map((block, idx) => {
                  const isSelected = block.id === selectedBlockId;
                  // widthPct controls inline width; 100 = full row
                  const widthPct = block.widthPct ?? 100;
                  return (
                    <div
                      key={block.id || idx}
                      id={`block-wrapper-${block.id}`}
                      draggable={!previewOnly}
                      onDragStart={(e) => handleDragStart(e, idx)}
                      onDragOver={(e) => handleDragOver(e, idx)}
                      onDrop={(e) => handleDrop(e, idx)}
                      onDragEnd={handleDragEnd}
                      style={{
                        width: `${widthPct}%`,
                        position: 'relative',
                        display: 'flex',
                        justifyContent: block.justifyContent || 'flex-start',
                        alignItems: block.alignItems || 'flex-start',
                        gap: block.gap ? `${block.gap}px` : undefined,
                        flexWrap: 'wrap',
                      }}
                      className={`group/section transition-all duration-200 ${
                        selectedBlockIds.has(block.id)
                          ? 'ring-2 ring-violet-500 ring-inset shadow-inner'
                          : isSelected
                          ? 'ring-2 ring-bloom-primary ring-inset shadow-inner'
                          : 'hover:ring-1 hover:ring-bloom-primary/40'
                      } ${dragOverIdx === idx ? 'ring-2 ring-dashed ring-bloom-primary/60' : ''}`}
                      onClick={(e) => handleBlockClick(e, block)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedBlockIds(prev => prev.size > 0 ? prev : new Set([block.id]));
                        setContextMenu({ x: e.clientX, y: e.clientY });
                      }}
                    >
                      {/* Drag handle (top-left grip) */}
                      {!previewOnly && (
                        <div
                          className="absolute top-1 left-1 z-40 opacity-0 group-hover/section:opacity-100 cursor-grab active:cursor-grabbing bg-slate-900/80 text-white rounded-lg p-1 transition-opacity"
                          title="Drag to reorder"
                          onMouseDown={(e) => e.stopPropagation()}
                        >
                          <GripVertical size={12} />
                        </div>
                      )}

                      {/* Floating Action Bar */}
                      <div className="absolute top-3 right-3 z-30 opacity-90 group-hover/section:opacity-100 transition-opacity bg-slate-900/90 text-white backdrop-blur-md px-3 py-1.5 rounded-xl shadow-xl flex items-center gap-1.5 text-xs border border-white/10">
                        <span className="font-bold text-[10px] text-bloom-primary mr-1.5">
                          {block.name || block.type}
                        </span>
                        <span className="font-mono text-[9px] text-slate-400">{widthPct}%</span>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleMoveUp(idx); }}
                          disabled={idx === 0}
                          className="p-1 hover:text-bloom-primary disabled:opacity-30 rounded hover:bg-white/10"
                          title="Move Up"
                        >
                          <MoveUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleMoveDown(idx); }}
                          disabled={idx === pageData.blocks.length - 1}
                          className="p-1 hover:text-bloom-primary disabled:opacity-30 rounded hover:bg-white/10"
                          title="Move Down"
                        >
                          <MoveDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDuplicate(idx); }}
                          className="p-1 hover:text-bloom-primary rounded hover:bg-white/10"
                          title="Duplicate Section"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); handleDeleteBlock(idx); }}
                          className="p-1 text-rose-400 hover:text-rose-300 rounded hover:bg-white/10"
                          title="Delete Section"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>

                      {/* Section Component Render */}
                      <BlockRenderer
                        block={block}
                        isSelected={isSelected}
                        previewMode={previewOnly}
                        onAddGridCard={() => handleAddGridCard(block.id)}
                        onAddColumn={() => handleAddColumn(block.id)}
                        onAddColumnItem={(columnIndex) => handleAddColumnItem(block.id, columnIndex)}
                      />

                      {/* Right-edge RESIZE HANDLE */}
                      {!previewOnly && (
                        <div
                          className="absolute top-0 right-0 h-full w-3 cursor-ew-resize z-40 flex items-center justify-center group/resize"
                          title="Drag to resize width"
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setBlockResizing({
                              blockId: block.id,
                              startX: e.clientX,
                              startWidth: widthPct
                            });
                          }}
                        >
                          <div className="w-1 h-10 rounded-full bg-slate-300/40 group-hover/resize:bg-bloom-primary transition-colors" />
                        </div>
                      )}

                      {/* In-Between Insert Divider */}
                      <div className="w-full relative group/insert py-2 flex items-center justify-center my-0.5 z-20">
                        <div className="absolute inset-x-6 h-px bg-slate-200 dark:bg-white/10 group-hover/insert:bg-bloom-primary/40 transition-colors"></div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddBlock('featureGrid', idx);
                          }}
                          className="relative z-10 px-3 py-1 bg-white dark:bg-bloom-dark text-slate-600 dark:text-gray-300 hover:text-white hover:bg-bloom-primary border border-slate-200 dark:border-white/15 rounded-full text-[10px] font-bold shadow-sm hover:shadow-md hover:scale-105 transition-all flex items-center gap-1 opacity-70 group-hover/insert:opacity-100"
                          title="Insert Section Below"
                        >
                          <Plus size={11} />
                          <span>Insert Below</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Prominent Bottom Add Section Banner */}
                <div className="p-8 border-t-2 border-dashed border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex flex-col items-center justify-center text-center">
                  <div className="w-10 h-10 rounded-2xl bg-bloom-primary/10 text-bloom-primary flex items-center justify-center mb-2.5 shadow-sm">
                    <Plus size={22} />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                    Add Next Section
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-gray-400 mb-4 max-w-sm">
                    Select a section below to add it at the bottom of your landing page:
                  </p>

                  {/* Quick One-Click Pills */}
                  <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl">
                    {[
                      { type: 'featureGrid', label: '+ Cards Grid' },
                      { type: 'text', label: '+ Text Paragraph' },
                      { type: 'heading', label: '+ Heading' },
                      { type: 'faq', label: '+ FAQ Accordion' },
                      { type: 'processSteps', label: '+ Process Steps' },
                      { type: 'contactForm', label: '+ Contact Form' },
                      { type: 'stats', label: '+ Stats Grid' },
                      { type: 'cta', label: '+ Call To Action' },
                      { type: 'image', label: '+ Image Showcase' },
                      { type: 'bulletList', label: '+ Checklist' },
                      { type: 'video', label: '+ Video Player' },
                      { type: 'testimonial', label: '+ Testimonial' },
                      { type: 'calendly', label: '+ Calendly' },
                      { type: 'divider', label: '+ Thin Line' }
                    ].map(item => (
                      <button
                        key={item.type}
                        type="button"
                        onClick={() => handleAddBlock(item.type)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-bloom-primary hover:text-bloom-primary transition-all shadow-sm hover:scale-105 active:scale-95"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  </div>
              </div>
            ) : (
              /* Empty Canvas Drop Target */
              <div className="p-16 text-center border-2 border-dashed border-slate-300 dark:border-white/10 m-6 rounded-2xl">
                <Layers size={36} className="mx-auto text-slate-400 mb-3" />
                <h4 className="text-base font-bold text-slate-800 dark:text-white mb-1">Canvas is empty</h4>
                <p className="text-xs text-slate-500 mb-4">Click any block from the left panel to insert it here.</p>
                <button
                  type="button"
                  onClick={() => handleAddBlock('hero')}
                  className="px-5 py-2.5 bg-bloom-primary text-white text-xs font-bold rounded-xl shadow-lg"
                >
                  Insert Hero Header
                </button>
              </div>
            )}
          </div>
        </main>

        {/* ── RIGHT SIDEBAR: INSPECTOR & PROPERTIES PANEL (Matching Image 3) ── */}
        {!previewOnly && showRightSidebar && (
          <>
            <aside
              style={{ width: `${rightSidebarWidth}px` }}
              className="bg-white dark:bg-bloom-dark border-l border-slate-200 dark:border-white/10 flex flex-col shrink-0 z-10 text-slate-800 dark:text-white"
            >
              {/* Inspector Tabs & Hide Icon */}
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
                  onClick={() => setRightTab('element')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    rightTab === 'element'
                      ? 'bg-bloom-primary text-white shadow-md'
                      : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <Sliders size={14} />
                  <span>Element</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('page')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    rightTab === 'page'
                      ? 'bg-bloom-primary text-white shadow-md'
                      : 'text-slate-600 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5'
                  }`}
                >
                  <FileText size={14} />
                  <span>Page</span>
                </button>
              </div>

            {/* TAB: ELEMENT INSPECTOR */}
            {rightTab === 'element' ? (
              selectedBlock ? (
                <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
                  {/* Selected Block Info Header */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-bloom-primary">
                        {selectedBlock.category}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        {selectedBlock.name}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDuplicate(selectedIndex)}
                        className="p-1.5 hover:text-bloom-primary rounded-lg hover:bg-slate-100 dark:hover:bg-white/10"
                        title="Duplicate"
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBlock(selectedIndex)}
                        className="p-1.5 text-rose-500 hover:text-rose-600 rounded-lg hover:bg-rose-500/10"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {/* ── LAYOUT TOOLBAR ───────────────────────────────── */}
                  <div className="border border-slate-200 dark:border-white/10 rounded-2xl overflow-hidden">
                    {/* Row 1: Horizontal justify */}
                    <div className="px-3 pt-2.5 pb-1.5 border-b border-slate-200 dark:border-white/10">
                      <p className="text-[9px] uppercase tracking-widest font-bold text-slate-400 mb-2">Horizontal Align</p>
                      <div className="flex gap-1">
                        {[
                          { val: 'flex-start',    icon: <AlignStartVertical size={13} />,   title: 'Left' },
                          { val: 'center',        icon: <AlignCenterVertical size={13} />,  title: 'Center' },
                          { val: 'flex-end',      icon: <AlignEndVertical size={13} />,     title: 'Right' },
                          { val: 'space-between', icon: <MoveHorizontal size={13} />,       title: 'Space Between' },
                          { val: 'space-around',  icon: <AlignJustify size={13} />,         title: 'Space Around' },
                          { val: 'space-evenly',  icon: <AlignJustify size={13} />,         title: 'Space Evenly' },
                        ].map(({ val, icon, title }) => {
                          const active = (selectedBlock?.justifyContent ?? 'flex-start') === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              title={title}
                              onClick={() => {
                                const alignMap = {
                                  'flex-start': 'left',
                                  'center': 'center',
                                  'flex-end': 'right',
                                  'space-between': 'center',
                                  'space-around': 'center',
                                  'space-evenly': 'center'
                                };
                                const newAlign = alignMap[val] || 'center';
                                setPageData(prev => ({
                                  ...prev,
                                  blocks: prev.blocks.map(b =>
                                    b.id === selectedBlock.id ? {
                                      ...b,
                                      justifyContent: val,
                                      data: {
                                        ...b.data,
                                        alignment: newAlign
                                      }
                                    } : b
                                  )
                                }));
                              }}
                              className={`flex-1 p-1.5 rounded-lg flex items-center justify-center transition-all ${
                                active
                                  ? 'bg-bloom-primary text-white shadow'
                                  : 'bg-slate-50 dark:bg-white/5 text-slate-500 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/10'
                              }`}
                            >
                              {icon}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Row 2: Vertical align */}
                    <div className="px-3 pt-2.5 pb-1.5 border-b border-slate-200 dark:border-white/10">
                      <p className="text-[9px] uppercase tracking-widest font-bold text-slate-400 mb-2">Vertical Align</p>
                      <div className="flex gap-1">
                        {[
                          { val: 'flex-start', icon: <AlignStartHorizontal size={13} />,  title: 'Top' },
                          { val: 'center',     icon: <AlignCenterHorizontal size={13} />, title: 'Middle' },
                          { val: 'flex-end',   icon: <AlignEndHorizontal size={13} />,    title: 'Bottom' },
                          { val: 'stretch',    icon: <AlignJustify size={13} className="rotate-90" />, title: 'Stretch' },
                        ].map(({ val, icon, title }) => {
                          const active = (selectedBlock?.alignItems ?? 'flex-start') === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              title={title}
                              onClick={() => {
                                setPageData(prev => ({
                                  ...prev,
                                  blocks: prev.blocks.map(b =>
                                    b.id === selectedBlock.id ? { ...b, alignItems: val } : b
                                  )
                                }));
                              }}
                              className={`flex-1 p-1.5 rounded-lg flex items-center justify-center transition-all ${
                                active
                                  ? 'bg-bloom-primary text-white shadow'
                                  : 'bg-slate-50 dark:bg-white/5 text-slate-500 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/10'
                              }`}
                            >
                              {icon}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Row 3: Gap */}
                    <div className="px-3 pt-2.5 pb-3">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-[9px] uppercase tracking-widest font-bold text-slate-400">Gap</p>
                        <span className="text-[10px] font-mono text-bloom-primary font-bold">
                          {selectedBlock?.gap ?? 0}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0" max="80" step="4"
                        value={selectedBlock?.gap ?? 0}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setPageData(prev => ({
                            ...prev,
                            blocks: prev.blocks.map(b =>
                              b.id === selectedBlock.id ? {
                                ...b,
                                gap: v,
                                data: {
                                  ...b.data,
                                  gap: v
                                }
                              } : b
                            )
                          }));
                        }}
                        className="w-full accent-bloom-primary"
                      />
                      <div className="flex justify-between text-[9px] text-slate-400 mt-0.5">
                        <span>None</span><span>80px</span>
                      </div>
                    </div>
                  </div>

                  {/* Section Design Variant Selector (3-4 Designs) */}
                  {DESIGN_VARIANTS_BY_TYPE[selectedBlock.type] && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1.5">
                        Section Design Style
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        {DESIGN_VARIANTS_BY_TYPE[selectedBlock.type].map((variant) => {
                          const current = selectedBlock.data.designVariant || 'classic';
                          const active = current === variant.value;
                          return (
                            <button
                              key={variant.value}
                              type="button"
                              onClick={() => handleUpdateBlockData(selectedBlock.id, 'designVariant', variant.value)}
                              className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border text-left transition-all ${
                                active
                                  ? 'bg-bloom-primary text-white border-bloom-primary shadow-sm'
                                  : 'bg-slate-50 dark:bg-black/30 text-slate-700 dark:text-gray-300 border-slate-200 dark:border-white/10 hover:border-bloom-primary/50'
                              }`}
                            >
                              {variant.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Dynamic Form Controls for this block */}
                  {/* Paragraph Content (for text block) */}
                  {selectedBlock.data.content !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">
                        Paragraph Text Content
                      </label>
                      <textarea
                        rows={6}
                        value={selectedBlock.data.content || ''}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'content', e.target.value)}
                        placeholder="Type paragraph text here..."
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-800 dark:text-gray-200 focus:outline-none focus:border-bloom-primary text-xs leading-relaxed"
                      />
                    </div>
                  )}

                  {/* Headline / Button Text (for heading, button, etc.) */}
                  {selectedBlock.data.text !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">
                        {selectedBlock.type === 'button' ? 'Button Label Text' : 'Headline Text'}
                      </label>
                      <input
                        type="text"
                        value={selectedBlock.data.text || ''}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'text', e.target.value)}
                        placeholder="Enter text..."
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-bloom-primary"
                      />
                    </div>
                  )}

                  {/* Heading Level (h1, h2, h3, h4) */}
                  {selectedBlock.data.level !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Heading Size Level</label>
                      <select
                        value={selectedBlock.data.level || 'h2'}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'level', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2"
                      >
                        <option value="h1">H1, Main Banner Title</option>
                        <option value="h2">H2, Section Header</option>
                        <option value="h3">H3, Sub-header</option>
                        <option value="h4">H4, Small Headline</option>
                      </select>
                    </div>
                  )}

                  {/* Alignment (left | center | right) */}
                  {selectedBlock.data.alignment !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Text Alignment</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['left', 'center', 'right'].map((align) => (
                          <button
                            key={align}
                            type="button"
                            onClick={() => handleUpdateBlockData(selectedBlock.id, 'alignment', align)}
                            className={`py-1.5 rounded-lg text-xs font-bold capitalize border transition-all ${
                              (selectedBlock.data.alignment || 'left') === align
                                ? 'bg-bloom-primary text-white border-bloom-primary'
                                : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-gray-300'
                            }`}
                          >
                            {align}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Size (small | normal | large) */}
                  {selectedBlock.data.size !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Font Scale</label>
                      <select
                        value={selectedBlock.data.size || 'normal'}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'size', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2"
                      >
                        <option value="small">Small Body</option>
                        <option value="normal">Normal Body</option>
                        <option value="large">Large / Lead Intro</option>
                      </select>
                    </div>
                  )}

                  {/* Title / Headline */}
                  {selectedBlock.data.title !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Headline / Title</label>
                      <input
                        type="text"
                        value={selectedBlock.data.title || ''}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'title', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-bloom-primary"
                      />
                    </div>
                  )}

                  {/* Subtitle / Description */}
                  {selectedBlock.data.subtitle !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Subtitle</label>
                      <textarea
                        rows={2}
                        value={selectedBlock.data.subtitle || ''}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'subtitle', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-800 dark:text-gray-200 focus:outline-none focus:border-bloom-primary"
                      />
                    </div>
                  )}

                  {/* Eyebrow Badge Text */}
                  {selectedBlock.data.badgeText !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Eyebrow Badge Text</label>
                      <input
                        type="text"
                        value={selectedBlock.data.badgeText || ''}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'badgeText', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-bloom-primary"
                      />
                    </div>
                  )}

                  {/* Custom Event / Offer / Holiday Scheduling Controls */}
                  {selectedBlock.type === 'promoEvent' && (
                    <div className="p-3.5 rounded-2xl bg-bloom-primary/5 border border-bloom-primary/20 space-y-3">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-bloom-primary">
                        Event / Offer Schedule & Details
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">Event Type</label>
                          <select
                            value={selectedBlock.data.eventType || 'offer'}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'eventType', e.target.value)}
                            className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[11px]"
                          >
                            <option value="offer">Special Offer</option>
                            <option value="discount">Discount</option>
                            <option value="holiday">Holiday</option>
                            <option value="event">Live Event</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">Theme Color</label>
                          <select
                            value={selectedBlock.data.accentColor || 'purple'}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'accentColor', e.target.value)}
                            className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[11px]"
                          >
                            <option value="purple">Purple / Indigo</option>
                            <option value="emerald">Emerald Green</option>
                            <option value="amber">Amber / Gold</option>
                            <option value="rose">Rose / Red</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">Highlight Tag (e.g. 20% OFF)</label>
                          <input
                            type="text"
                            value={selectedBlock.data.discountValue || ''}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'discountValue', e.target.value)}
                            placeholder="20% OFF"
                            className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-[11px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">Promo Code (Optional)</label>
                          <input
                            type="text"
                            value={selectedBlock.data.discountCode || ''}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'discountCode', e.target.value)}
                            placeholder="HOLIDAY20"
                            className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] font-mono uppercase"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] font-semibold text-slate-600 dark:text-gray-400">Start Date & Time (Optional)</label>
                          {selectedBlock.data.startDate && (
                            <button
                              type="button"
                              onClick={() => handleUpdateBlockData(selectedBlock.id, 'startDate', '')}
                              className="text-[10px] text-rose-500 hover:underline"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                        <input
                          type="datetime-local"
                          value={selectedBlock.data.startDate || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'startDate', e.target.value)}
                          className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-[11px]"
                        />
                        <p className="text-[10px] text-slate-500 dark:text-gray-400 mt-0.5">
                          Leave empty to appear immediately.
                        </p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] font-semibold text-slate-600 dark:text-gray-400">End Date & Time (Auto-End)</label>
                          <div className="flex gap-1">
                            {[
                              { label: '+24h', days: 1 },
                              { label: '+3d', days: 3 },
                              { label: '+7d', days: 7 },
                            ].map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                  const dt = new Date(Date.now() + preset.days * 24 * 60 * 60 * 1000);
                                  const localIso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                                  handleUpdateBlockData(selectedBlock.id, 'endDate', localIso);
                                }}
                                className="px-1.5 py-0.5 rounded bg-bloom-primary/15 text-bloom-primary text-[9px] font-bold hover:bg-bloom-primary hover:text-white transition-colors"
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="datetime-local"
                          value={selectedBlock.data.endDate || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'endDate', e.target.value)}
                          className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-[11px]"
                        />
                      </div>

                      <div className="space-y-2 pt-1">
                        <label className="flex items-center gap-2 cursor-pointer text-[11px]">
                          <input
                            type="checkbox"
                            checked={selectedBlock.data.showCountdown !== false}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'showCountdown', e.target.checked)}
                            className="rounded accent-bloom-primary"
                          />
                          <span>Show Live Countdown Timer</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-[11px]">
                          <input
                            type="checkbox"
                            checked={selectedBlock.data.autoHideOnEnd !== false}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'autoHideOnEnd', e.target.checked)}
                            className="rounded accent-bloom-primary"
                          />
                          <span>Auto-Remove from Site When Ended</span>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">Button Text</label>
                          <input
                            type="text"
                            value={selectedBlock.data.btnText || ''}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'btnText', e.target.value)}
                            className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-[11px]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">Button URL</label>
                          <input
                            type="text"
                            value={selectedBlock.data.btnUrl || ''}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'btnUrl', e.target.value)}
                            className="w-full bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-[11px]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Checklist Items Editor */}
                  {selectedBlock.data.items !== undefined && Array.isArray(selectedBlock.data.items) && (
                    <div className="space-y-2">
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Checklist Items</label>
                      {selectedBlock.data.items.map((item, iIdx) => (
                        <div key={iIdx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={typeof item === 'string' ? item : (item.title || '')}
                            onChange={(e) => {
                              const newItems = [...selectedBlock.data.items];
                              if (typeof item === 'string') {
                                newItems[iIdx] = e.target.value;
                              } else {
                                newItems[iIdx] = { ...item, title: e.target.value };
                              }
                              handleUpdateBlockData(selectedBlock.id, 'items', newItems);
                            }}
                            className="flex-1 bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const newItems = selectedBlock.data.items.filter((_, idx) => idx !== iIdx);
                              handleUpdateBlockData(selectedBlock.id, 'items', newItems);
                            }}
                            className="p-1.5 text-rose-500 hover:text-rose-600 rounded"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => {
                          const newItems = [...selectedBlock.data.items, 'New item detail'];
                          handleUpdateBlockData(selectedBlock.id, 'items', newItems);
                        }}
                        className="w-full py-1.5 text-xs text-bloom-primary border border-dashed border-bloom-primary/30 rounded-lg hover:bg-bloom-primary/5 font-semibold"
                      >
                        + Add Bullet Item
                      </button>
                    </div>
                  )}

                  {/* Video / External Embed URL */}
                  {(selectedBlock.data.videoUrl !== undefined || selectedBlock.data.calendlyUrl !== undefined) && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">
                        {selectedBlock.data.videoUrl !== undefined ? 'Video URL (YouTube/Vimeo/MP4)' : 'Calendly Booking URL'}
                      </label>
                      <input
                        type="text"
                        value={selectedBlock.data.videoUrl || selectedBlock.data.calendlyUrl || ''}
                        onChange={(e) => {
                          const key = selectedBlock.data.videoUrl !== undefined ? 'videoUrl' : 'calendlyUrl';
                          handleUpdateBlockData(selectedBlock.id, key, e.target.value);
                        }}
                        placeholder="https://..."
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-mono text-bloom-primary"
                      />
                    </div>
                  )}

                  {/* Form Submit Button Label */}
                  {selectedBlock.data.submitBtnText !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Form Submit Button</label>
                      <input
                        type="text"
                        value={selectedBlock.data.submitBtnText || ''}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'submitBtnText', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2"
                      />
                    </div>
                  )}

                  {/* Testimonial Author Details */}
                  {selectedBlock.data.authorName !== undefined && (
                    <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Author Name</label>
                        <input
                          type="text"
                          value={selectedBlock.data.authorName || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'authorName', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Role & Company</label>
                        <input
                          type="text"
                          value={selectedBlock.data.authorRole || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'authorRole', e.target.value)}
                          placeholder="Managing Director, Investment Partners"
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2"
                        />
                      </div>
                    </div>
                  )}

                  {/* CTA Buttons */}
                  {selectedBlock.data.primaryBtnText !== undefined && (
                    <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-white/10">
                      <span className="font-bold text-slate-700 dark:text-gray-300 block">Primary CTA Button</span>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={selectedBlock.data.primaryBtnText || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'primaryBtnText', e.target.value)}
                          placeholder="Button Label"
                          className="bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5"
                        />
                        <input
                          type="text"
                          value={selectedBlock.data.primaryBtnUrl || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'primaryBtnUrl', e.target.value)}
                          placeholder="URL (/contact)"
                          className="bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1.5"
                        />
                      </div>
                    </div>
                  )}

                  {/* Quote author */}
                  {selectedBlock.data.quote !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Quote Text</label>
                      <textarea
                        rows={3}
                        value={selectedBlock.data.quote || ''}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'quote', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-800 dark:text-gray-200"
                      />
                    </div>
                  )}

                  {/* Image URL */}
                  {selectedBlock.data.imageUrl !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Image URL</label>
                      <input
                        type="text"
                        value={selectedBlock.data.imageUrl || ''}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'imageUrl', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2"
                      />
                    </div>
                  )}

                  {/* Columns */}
                  {selectedBlock.data.columns !== undefined && (
                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Columns</label>
                      <select
                        value={selectedBlock.data.columns || 3}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'columns', parseInt(e.target.value))}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2"
                      >
                        <option value={2}>2 Columns</option>
                        <option value={3}>3 Columns</option>
                        <option value={4}>4 Columns</option>
                      </select>
                    </div>
                  )}

                  {/* Cards / Bullets / Multi-Item Editor */}
                  <BlockItemsEditor
                    block={selectedBlock}
                    onUpdateField={(field, val) => handleUpdateBlockData(selectedBlock.id, field, val)}
                  />

                  {/* ── UNIVERSAL STYLE, LAYOUT & MICRO-ANIMATIONS (All Elements) ── */}
                  <div className="pt-4 mt-4 border-t border-slate-200 dark:border-white/10 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-bloom-primary flex items-center gap-1.5">
                        <Sparkles size={12} />
                        Style, Layout & Motion
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const styleKeys = [
                            'textColor', 'bgColor', 'bgImage', 'bgOverlayOpacity', 'bgSize', 'bgPosition',
                            'textGradientEnabled', 'textGradientFrom', 'textGradientTo', 'textGradientDir',
                            'bgGradientEnabled', 'bgGradientFrom', 'bgGradientTo', 'bgGradientDir',
                            'fontFamily', 'fontWeight', 'textScale', 'maxWidth', 'paddingY', 'paddingX',
                            'borderRadius', 'textAlign', 'blockAlign', 'offsetX', 'offsetY',
                            'animation', 'hoverEffect', 'animationDuration'
                          ];
                          setPageData(prev => ({
                            ...prev,
                            blocks: prev.blocks.map(b => {
                              if (b.id !== selectedBlock.id) return b;
                              const nextData = { ...b.data };
                              styleKeys.forEach(k => { delete nextData[k]; });
                              return { ...b, data: nextData };
                            })
                          }));
                          toast.success('Reset element styles');
                        }}
                        className="text-[10px] font-semibold text-slate-400 hover:text-rose-500 transition-colors"
                      >
                        Reset Styles
                      </button>
                    </div>

                    {/* Colors */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Text Color</label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={selectedBlock.data.textColor || '#0f172a'}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'textColor', e.target.value)}
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={selectedBlock.data.textColor || ''}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'textColor', e.target.value)}
                            placeholder="Default"
                            className="w-full min-w-0 bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 font-mono text-[11px]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Bg Color</label>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={selectedBlock.data.bgColor || '#ffffff'}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgColor', e.target.value)}
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/10 bg-transparent cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={selectedBlock.data.bgColor || ''}
                            onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgColor', e.target.value)}
                            placeholder="Default"
                            className="w-full min-w-0 bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 font-mono text-[11px]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Text Gradient */}
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-2">
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="font-semibold text-slate-700 dark:text-gray-300 text-[11px]">Text Gradient</span>
                        <input
                          type="checkbox"
                          checked={Boolean(selectedBlock.data.textGradientEnabled)}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'textGradientEnabled', e.target.checked)}
                          className="accent-bloom-primary rounded"
                        />
                      </label>
                      {selectedBlock.data.textGradientEnabled && (
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <div>
                            <span className="block text-[10px] text-slate-500 mb-0.5">From</span>
                            <input
                              type="color"
                              value={selectedBlock.data.textGradientFrom || '#5D5CDE'}
                              onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'textGradientFrom', e.target.value)}
                              className="w-full h-7 rounded border border-slate-200 dark:border-white/10 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-500 mb-0.5">To</span>
                            <input
                              type="color"
                              value={selectedBlock.data.textGradientTo || '#38BDF8'}
                              onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'textGradientTo', e.target.value)}
                              className="w-full h-7 rounded border border-slate-200 dark:border-white/10 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-500 mb-0.5">Angle</span>
                            <select
                              value={selectedBlock.data.textGradientDir || 'to right'}
                              onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'textGradientDir', e.target.value)}
                              className="w-full h-7 bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded px-1 text-[10px]"
                            >
                              <option value="to right">→ Right</option>
                              <option value="to bottom">↓ Down</option>
                              <option value="135deg">↘ 135°</option>
                              <option value="45deg">↗ 45°</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Background Gradient */}
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-2">
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="font-semibold text-slate-700 dark:text-gray-300 text-[11px]">Background Gradient</span>
                        <input
                          type="checkbox"
                          checked={Boolean(selectedBlock.data.bgGradientEnabled)}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgGradientEnabled', e.target.checked)}
                          className="accent-bloom-primary rounded"
                        />
                      </label>
                      {selectedBlock.data.bgGradientEnabled && (
                        <div className="grid grid-cols-3 gap-1.5 pt-1">
                          <div>
                            <span className="block text-[10px] text-slate-500 mb-0.5">From</span>
                            <input
                              type="color"
                              value={selectedBlock.data.bgGradientFrom || '#5D5CDE'}
                              onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgGradientFrom', e.target.value)}
                              className="w-full h-7 rounded border border-slate-200 dark:border-white/10 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-500 mb-0.5">To</span>
                            <input
                              type="color"
                              value={selectedBlock.data.bgGradientTo || '#3B82F6'}
                              onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgGradientTo', e.target.value)}
                              className="w-full h-7 rounded border border-slate-200 dark:border-white/10 bg-transparent cursor-pointer"
                            />
                          </div>
                          <div>
                            <span className="block text-[10px] text-slate-500 mb-0.5">Angle</span>
                            <select
                              value={selectedBlock.data.bgGradientDir || '135deg'}
                              onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgGradientDir', e.target.value)}
                              className="w-full h-7 bg-white dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded px-1 text-[10px]"
                            >
                              <option value="135deg">↘ 135°</option>
                              <option value="to right">→ Right</option>
                              <option value="to bottom">↓ Down</option>
                              <option value="45deg">↗ 45°</option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Background Image */}
                    <div className="space-y-2">
                      <label className="block font-semibold text-slate-700 dark:text-gray-300">Background Image URL</label>
                      <input
                        type="text"
                        value={selectedBlock.data.bgImage || ''}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgImage', e.target.value)}
                        placeholder="https://images.unsplash.com/..."
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-[11px]"
                      />
                      {selectedBlock.data.bgImage && (
                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <div>
                            <label className="block text-[10px] text-slate-500 mb-1">
                              Overlay ({selectedBlock.data.bgOverlayOpacity ?? 40}%)
                            </label>
                            <input
                              type="range"
                              min={0}
                              max={90}
                              value={selectedBlock.data.bgOverlayOpacity ?? 40}
                              onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgOverlayOpacity', Number(e.target.value))}
                              className="w-full accent-bloom-primary"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] text-slate-500 mb-1">Bg Fit / Position</label>
                            <div className="flex gap-1">
                              <select
                                value={selectedBlock.data.bgSize || 'cover'}
                                onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgSize', e.target.value)}
                                className="w-1/2 bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-1.5 py-1 text-[10px]"
                              >
                                <option value="cover">Cover</option>
                                <option value="contain">Contain</option>
                              </select>
                              <select
                                value={selectedBlock.data.bgPosition || 'center'}
                                onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'bgPosition', e.target.value)}
                                className="w-1/2 bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-1.5 py-1 text-[10px]"
                              >
                                <option value="center">Center</option>
                                <option value="top">Top</option>
                                <option value="bottom">Bottom</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Font Family & Weight */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Font Family</label>
                        <select
                          value={selectedBlock.data.fontFamily || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'fontFamily', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-2 text-[11px]"
                        >
                          <option value="">Default</option>
                          <option value="Inter, system-ui, sans-serif">Inter (Sans)</option>
                          <option value="Poppins, system-ui, sans-serif">Poppins</option>
                          <option value="Georgia, serif">Georgia (Serif)</option>
                          <option value="'Playfair Display', Georgia, serif">Playfair Display</option>
                          <option value="'JetBrains Mono', monospace">JetBrains Mono</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Font Weight</label>
                        <select
                          value={selectedBlock.data.fontWeight || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'fontWeight', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-2 text-[11px]"
                        >
                          <option value="">Default</option>
                          <option value="400">Regular (400)</option>
                          <option value="500">Medium (500)</option>
                          <option value="600">Semibold (600)</option>
                          <option value="700">Bold (700)</option>
                          <option value="800">Extrabold (800)</option>
                        </select>
                      </div>
                    </div>

                    {/* Size: Scale, Max Width, Padding, Corner Radius */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Element Scale</label>
                        <select
                          value={selectedBlock.data.textScale || '1'}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'textScale', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-2 text-[11px]"
                        >
                          <option value="0.85">Compact (85%)</option>
                          <option value="0.92">Small (92%)</option>
                          <option value="1">Normal (100%)</option>
                          <option value="1.1">Large (110%)</option>
                          <option value="1.25">XL (125%)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Max Width</label>
                        <select
                          value={selectedBlock.data.maxWidth || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'maxWidth', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-2 text-[11px]"
                        >
                          <option value="">Full Width</option>
                          <option value="1280px">Wide (1280px)</option>
                          <option value="1024px">Container (1024px)</option>
                          <option value="768px">Narrow (768px)</option>
                          <option value="576px">Compact (576px)</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">Pad Y</label>
                        <select
                          value={selectedBlock.data.paddingY || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'paddingY', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[11px]"
                        >
                          <option value="">Auto</option>
                          <option value="0px">0px</option>
                          <option value="16px">16px</option>
                          <option value="32px">32px</option>
                          <option value="56px">56px</option>
                          <option value="80px">80px</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">Pad X</label>
                        <select
                          value={selectedBlock.data.paddingX || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'paddingX', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[11px]"
                        >
                          <option value="">Auto</option>
                          <option value="0px">0px</option>
                          <option value="16px">16px</option>
                          <option value="32px">32px</option>
                          <option value="48px">48px</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">Corner Radius</label>
                        <select
                          value={selectedBlock.data.borderRadius || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'borderRadius', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1.5 text-[11px]"
                        >
                          <option value="">Default (0px)</option>
                          <option value="0px">Sharp (0px)</option>
                          <option value="4px">4px</option>
                          <option value="8px">8px</option>
                          <option value="12px">12px</option>
                          <option value="16px">16px</option>
                          <option value="24px">24px</option>
                          <option value="32px">32px</option>
                          <option value="9999px">Pill (Full)</option>
                        </select>
                      </div>
                    </div>

                    {/* Positioning: Text Align, Block Align, X/Y Offset */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Text Align</label>
                        <select
                          value={selectedBlock.data.textAlign || ''}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'textAlign', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-2 text-[11px]"
                        >
                          <option value="">Default</option>
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Block Position</label>
                        <select
                          value={selectedBlock.data.blockAlign || 'center'}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'blockAlign', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-2 text-[11px]"
                        >
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">
                          Offset X ({selectedBlock.data.offsetX || 0}px)
                        </label>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          value={selectedBlock.data.offsetX || 0}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'offsetX', Number(e.target.value))}
                          className="w-full accent-bloom-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-gray-400 mb-1">
                          Offset Y ({selectedBlock.data.offsetY || 0}px)
                        </label>
                        <input
                          type="range"
                          min={-100}
                          max={100}
                          value={selectedBlock.data.offsetY || 0}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'offsetY', Number(e.target.value))}
                          className="w-full accent-bloom-primary"
                        />
                      </div>
                    </div>

                    {/* Micro-Animations */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Animation</label>
                        <select
                          value={selectedBlock.data.animation || 'none'}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'animation', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-2 text-[11px]"
                        >
                          <option value="none">None</option>
                          <option value="fadeUp">Fade Up</option>
                          <option value="fadeIn">Fade In</option>
                          <option value="slideLeft">Slide Left</option>
                          <option value="slideRight">Slide Right</option>
                          <option value="zoomIn">Zoom In</option>
                          <option value="float">Gentle Float</option>
                          <option value="pulseGlow">Pulse Glow</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Hover Effect</label>
                        <select
                          value={selectedBlock.data.hoverEffect || 'none'}
                          onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'hoverEffect', e.target.value)}
                          className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-2 text-[11px]"
                        >
                          <option value="none">None</option>
                          <option value="lift">Lift Up</option>
                          <option value="scale">Subtle Scale</option>
                          <option value="glow">Soft Glow</option>
                          <option value="tilt">3D Tilt</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Animation Speed</label>
                      <select
                        value={selectedBlock.data.animationDuration || '0.6s'}
                        onChange={(e) => handleUpdateBlockData(selectedBlock.id, 'animationDuration', e.target.value)}
                        className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-2 text-[11px]"
                      >
                        <option value="0.35s">Fast (0.35s)</option>
                        <option value="0.6s">Normal (0.6s)</option>
                        <option value="1s">Slow (1.0s)</option>
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                /* No element selected empty state (matching Image 3) */
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-3 text-slate-400">
                    <Sparkles size={24} />
                  </div>
                  <h4 className="text-sm font-bold text-slate-800 dark:text-white mb-1">No Element Selected</h4>
                  <p className="text-xs text-slate-500 max-w-xs">
                    Click any section on the canvas to configure its contents, styling, and parameters.
                  </p>
                </div>
              )
            ) : (
              /* TAB: PAGE LEVEL SETTINGS (Matching Image 3) */
              <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">Page Title</label>
                  <input
                    type="text"
                    value={pageData.title}
                    onChange={(e) => setPageData({ ...pageData, title: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-slate-900 dark:text-white font-bold"
                  />
                </div>

                {/* Page Location & Prefix Selector */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">
                    Website Section / Location
                  </label>
                  <select
                    value={pageData.urlPrefix !== undefined ? pageData.urlPrefix : 'services/'}
                    onChange={(e) => {
                      const nextPrefix = e.target.value;
                      const match = nextPrefix.match(/^services\/([^/]+)\/$/);
                      setPageData({
                        ...pageData,
                        urlPrefix: nextPrefix,
                        parentServiceId: match ? match[1] : null,
                      });
                    }}
                    className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  >
                    <optgroup label="Main Sections">
                      <option value="services/">💼 Services Section (/services/...)</option>
                      <option value="">🌐 Website Root (Direct /...)</option>
                      <option value="p/">📄 Pages Directory (/p/...)</option>
                      <option value="about/">🏢 Company & About (/about/...)</option>
                    </optgroup>
                    <optgroup label="Sub-Pages under a Service">
                      {servicesData.map((svc) => (
                        <option key={svc.id} value={`services/${svc.id}/`}>
                          ↳ {svc.title} (/services/{svc.id}/...)
                        </option>
                      ))}
                    </optgroup>
                  </select>
                  {pageData.parentServiceId && (
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs text-bloom-primary font-medium bg-bloom-primary/10 border border-bloom-primary/20 px-2.5 py-1 rounded-lg">
                      <span>Sub-page of:</span>
                      <span className="font-bold">
                        {servicesData.find((s) => s.id === pageData.parentServiceId)?.title || pageData.parentServiceId}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">URL Slug</label>
                  <input
                    type="text"
                    value={pageData.slug}
                    onChange={(e) => setPageData({ ...pageData, slug: generateSlug(e.target.value) })}
                    className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-bloom-primary font-mono font-bold"
                  />
                  <div className="flex items-center gap-1.5 mt-1.5 text-[11px] font-mono text-bloom-primary bg-bloom-primary/10 border border-bloom-primary/20 px-2 py-1 rounded-lg">
                    <Globe size={11} className="shrink-0" />
                    <span className="truncate">{getPageUrl(pageData)}</span>
                  </div>
                </div>

                {/* Include in Navigation */}
                <div className="p-3.5 bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white text-xs block">
                      Include in Services Dropdown
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-gray-400">
                      Shows page in main Navbar automatically.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={pageData.includeInNav}
                    onChange={(e) => setPageData({ ...pageData, includeInNav: e.target.checked })}
                    className="w-4 h-4 rounded accent-bloom-primary cursor-pointer"
                  />
                </div>

                {/* Published Page Theme */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">
                    Published Page Theme
                  </label>
                  <select
                    value={pageData.pageTheme || 'dark'}
                    onChange={(e) => setPageData({ ...pageData, pageTheme: e.target.value })}
                    className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-900 dark:text-white"
                  >
                    <option value="dark">🌙 Dark Theme (Default)</option>
                    <option value="light">☀️ Light Theme</option>
                    <option value="auto">🔄 Follow Site Theme</option>
                  </select>
                  <p className="text-[11px] text-slate-500 dark:text-gray-400 mt-1">
                    Controls whether visitors see this published page in Dark or Light mode.
                  </p>
                </div>

                {/* SEO Description */}
                <div>
                  <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">SEO Description</label>
                  <textarea
                    rows={3}
                    value={pageData.seoDescription}
                    onChange={(e) => setPageData({ ...pageData, seoDescription: e.target.value })}
                    placeholder="Meta description for search engines..."
                    className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-800 dark:text-gray-200"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 dark:text-gray-300 mb-1">SEO Keywords</label>
                  <input
                    type="text"
                    value={pageData.seoKeywords}
                    onChange={(e) => setPageData({ ...pageData, seoKeywords: e.target.value })}
                    placeholder="real estate modeling, underwriting..."
                    className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-slate-800 dark:text-gray-200"
                  />
                </div>
              </div>
            )}
            </aside>
          </>
        )}

        {/* Floating Reopen Right Sidebar Button when Hidden */}
        {!previewOnly && !showRightSidebar && (
          <button
            type="button"
            onClick={() => setShowRightSidebar(true)}
            title="Show Right Sidebar (Content)"
            className="absolute right-3 top-3 z-30 p-2 rounded-xl bg-white dark:bg-bloom-dark text-slate-700 dark:text-white border border-slate-200 dark:border-white/15 shadow-lg hover:text-bloom-primary hover:border-bloom-primary transition-all flex items-center gap-1.5 text-xs font-bold"
          >
            <PanelRightOpen size={16} />
          </button>
        )}
      </div>

      {rubberBand && (
        <div
          className="fixed pointer-events-none z-[80] border-2 border-violet-500 bg-violet-500/10"
          style={{
            left: `${canvasRef.current?.getBoundingClientRect().left + rubberBand.x}px`,
            top: `${canvasRef.current?.getBoundingClientRect().top + rubberBand.y}px`,
            width: `${rubberBand.w}px`,
            height: `${rubberBand.h}px`
          }}
        />
      )}

      {contextMenu && (
        <div
          className="fixed z-[90] w-52 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-bloom-dark shadow-2xl p-1.5 text-slate-800 dark:text-white"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onContextMenu={(e) => e.preventDefault()}
          onMouseLeave={closeContextMenu}
        >
          {selectedBlockIds.size >= 2 ? (
            <button
              type="button"
              onClick={handleGroupIntoContainer}
              className="w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-bloom-primary/10 hover:text-bloom-primary"
            >
              <Group size={15} />
              Make Container
              <span className="ml-auto text-[10px] opacity-60">{selectedBlockIds.size} items</span>
            </button>
          ) : selectedBlock?.type === 'container' ? (
            <button
              type="button"
              onClick={() => handleUngroup(selectedBlock.id)}
              className="w-full px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-bloom-primary/10 hover:text-bloom-primary"
            >
              <Ungroup size={15} />
              Ungroup Container
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { closeContextMenu(); toast('Select 2 or more blocks to make a container'); }}
              className="w-full px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 text-slate-500"
            >
              <MousePointerClick size={15} />
              Select 2+ blocks to group
            </button>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* SETTINGS MODAL */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {showSettingsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fadeIn"
          onClick={() => setShowSettingsModal(false)}
        >
          <div
            className="relative w-full max-w-lg bg-white dark:bg-bloom-dark border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl text-slate-900 dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-200 dark:border-white/10">
              <h3 className="text-xl font-bold flex items-center gap-2">
                <Settings size={20} className="text-bloom-primary" />
                Page Settings & SEO
              </h3>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-gray-300 mb-1">Page Title</label>
                <input
                  type="text"
                  value={pageData.title}
                  onChange={(e) => setPageData({ ...pageData, title: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-gray-300 mb-1">
                  Website Section / Location
                </label>
                <select
                  value={pageData.urlPrefix !== undefined ? pageData.urlPrefix : 'services/'}
                  onChange={(e) => {
                    const nextPrefix = e.target.value;
                    const match = nextPrefix.match(/^services\/([^/]+)\/$/);
                    setPageData({
                      ...pageData,
                      urlPrefix: nextPrefix,
                      parentServiceId: match ? match[1] : null,
                    });
                  }}
                  className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                >
                  <optgroup label="Main Sections">
                    <option value="services/">💼 Services Section (/services/...)</option>
                    <option value="">🌐 Website Root (Direct /...)</option>
                    <option value="p/">📄 Pages Directory (/p/...)</option>
                    <option value="about/">🏢 Company & About (/about/...)</option>
                  </optgroup>
                  <optgroup label="Sub-Pages under a Service">
                    {servicesData.map((svc) => (
                      <option key={svc.id} value={`services/${svc.id}/`}>
                        ↳ {svc.title} (/services/{svc.id}/...)
                      </option>
                    ))}
                  </optgroup>
                </select>
                {pageData.parentServiceId && (
                  <div className="mt-1.5 flex items-center gap-1.5 text-xs text-bloom-primary font-medium bg-bloom-primary/10 border border-bloom-primary/20 px-2.5 py-1 rounded-lg">
                    <span>Sub-page of:</span>
                    <span className="font-bold">
                      {servicesData.find((s) => s.id === pageData.parentServiceId)?.title || pageData.parentServiceId}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-gray-300 mb-1">URL Slug</label>
                <input
                  type="text"
                  value={pageData.slug}
                  onChange={(e) => setPageData({ ...pageData, slug: generateSlug(e.target.value) })}
                  className="w-full bg-slate-50 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 font-mono text-bloom-primary"
                />
                <div className="flex items-center gap-1.5 mt-1.5 text-xs font-mono text-bloom-primary bg-bloom-primary/10 border border-bloom-primary/20 px-2.5 py-1.5 rounded-lg">
                  <Globe size={13} className="shrink-0" />
                  <span className="truncate">{getPageUrl(pageData)}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl flex items-center justify-between">
                <div>
                  <span className="font-bold block text-xs">Include in Services Dropdown</span>
                  <span className="text-[11px] text-slate-500">Adds link to main navigation.</span>
                </div>
                <input
                  type="checkbox"
                  checked={pageData.includeInNav}
                  onChange={(e) => setPageData({ ...pageData, includeInNav: e.target.checked })}
                  className="w-4 h-4 rounded accent-bloom-primary cursor-pointer"
                />
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="px-6 py-2.5 bg-bloom-primary text-white font-bold rounded-xl text-xs hover:bg-bloom-primary/90"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ── SITE-WIDE EVENTS, OFFERS & POPUPS MODAL ───────────────────────── */}
      <EventManagerModal
        isOpen={showEventManagerModal}
        onClose={() => setShowEventManagerModal(false)}
      />

      {/* ── NAVBAR NAVIGATION MANAGER MODAL ───────────────────────────────── */}
      {showNavManageModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 animate-fadeIn"
          onClick={() => setShowNavManageModal(false)}
        >
          <div
            className="relative w-full max-w-lg bg-white dark:bg-bloom-dark border border-slate-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-2xl p-6 sm:p-8 text-slate-900 dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-200 dark:border-white/10">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <Globe className="text-bloom-primary" size={20} />
                  Navbar Navigation Manager
                </h3>
                <p className="text-xs text-slate-500 dark:text-gray-400 mt-0.5">
                  Toggle which CMS pages show up in the Services dropdown
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNavManageModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto custom-studio-scrollbar">
              {navLoading ? (
                <div className="py-8 text-center text-xs text-slate-400">Loading CMS pages...</div>
              ) : navPages.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">No CMS pages found yet.</div>
              ) : (
                navPages.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-2xl flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold truncate">{p.title}</h4>
                      <span className="text-xs text-slate-500 dark:text-gray-400 font-mono truncate block">
                        {getPageUrl(p)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleNavPresence(p.id, p.includeInNav)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                        p.includeInNav
                          ? 'bg-bloom-primary text-white shadow-sm'
                          : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-gray-300 hover:bg-slate-300 dark:hover:bg-white/20'
                      }`}
                    >
                      {p.includeInNav ? 'In Navbar ✓' : 'Hidden'}
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowNavManageModal(false)}
                className="px-6 py-2.5 bg-bloom-primary text-white font-bold rounded-xl text-xs hover:opacity-90"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PageBuilder;
