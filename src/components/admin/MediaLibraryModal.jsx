import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import {
  X, Upload, Image as ImageIcon, Film, Video, Search,
  Grid, List, Copy, Check, Trash2, AlertCircle, Loader2,
  CheckCircle2, RefreshCw
} from 'lucide-react';
import { uploadMediaToCloudinary, validateMediaFile } from '../../utils/cloudinary';
import {
  saveMediaMetadata,
  fetchMediaLibrary,
  deleteMediaMetadata,
  formatFileSize,
} from '../../utils/mediaStorage';
import { parseVideoUrl, sanitizeMediaText } from '../../utils/videoParser';
import { VideoPlayerBlock } from '../blog/MediaBlocks';

const MediaLibraryModal = ({
  isOpen,
  onClose,
  onInsertMedia, // ({ type: 'image' | 'gif' | 'video', data }) => void
  initialTab = 'library', // 'library' | 'video'
  editingMedia = null, // { type: 'image' | 'gif' | 'video', data }
  selectionMode = 'block', // 'block' (full config) | 'url-only' (e.g. cover image)
}) => {
  const [activeMode, setActiveMode] = useState(initialTab);

  // ── Media Library State ────────────────────────────────────────────────────
  const [mediaFilter, setMediaFilter] = useState('all'); // 'all' | 'image' | 'gif'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [searchQuery, setSearchQuery] = useState('');
  const [mediaItems, setMediaItems] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [lastDoc, setLastDoc] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Upload state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  // Selected image/GIF configuration state
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [mediaConfig, setMediaConfig] = useState({
    alt: '',
    caption: '',
    alignment: 'center',
    width: '100%',
  });

  // ── External Video State ───────────────────────────────────────────────────
  const [videoForm, setVideoForm] = useState({
    originalUrl: '',
    title: '',
    posterUrl: '',
    caption: '',
    aspectRatio: '16:9',
    alignment: 'center',
    controls: true,
    autoplay: false,
    muted: false,
    loop: false,
    fullscreen: true,
  });
  const [previewVideoData, setPreviewVideoData] = useState(null);

  // Sync modal state when opened or editingMedia changes
  useEffect(() => {
    if (!isOpen) return;

    if (editingMedia) {
      if (editingMedia.type === 'video') {
        setActiveMode('video');
        const d = editingMedia.data || {};
        setVideoForm({
          originalUrl: d.originalUrl || '',
          title: d.title || '',
          posterUrl: d.posterUrl || '',
          caption: d.caption || '',
          aspectRatio: d.aspectRatio || '16:9',
          alignment: d.alignment || 'center',
          controls: d.controls !== false,
          autoplay: Boolean(d.autoplay),
          muted: Boolean(d.muted),
          loop: Boolean(d.loop),
          fullscreen: d.fullscreen !== false,
        });
        setPreviewVideoData(d.originalUrl ? d : null);
      } else {
        setActiveMode('library');
        const d = editingMedia.data || {};
        setSelectedMedia({
          secureUrl: d.url,
          publicId: d.publicId || '',
          fileName: d.alt || 'Selected Media',
          mediaType: editingMedia.type === 'gif' ? 'gif' : 'image',
        });
        setMediaConfig({
          alt: d.alt || '',
          caption: d.caption || '',
          alignment: d.alignment || 'center',
          width: d.width || '100%',
        });
      }
    } else {
      setActiveMode(initialTab);
      setSelectedMedia(null);
      setMediaConfig({ alt: '', caption: '', alignment: 'center', width: '100%' });
      setVideoForm({
        originalUrl: '',
        title: '',
        posterUrl: '',
        caption: '',
        aspectRatio: '16:9',
        alignment: 'center',
        controls: true,
        autoplay: false,
        muted: false,
        loop: false,
        fullscreen: true,
      });
      setPreviewVideoData(null);
    }
    setUploadError('');
  }, [isOpen, initialTab, editingMedia]);

  // Load Media Library from Firestore
  const loadMedia = useCallback(async (reset = true) => {
    setLoadingMedia(true);
    try {
      const res = await fetchMediaLibrary({
        mediaType: mediaFilter,
        pageSize: 18,
        lastDoc: reset ? null : lastDoc,
      });
      setMediaItems((prev) => (reset ? res.items : [...prev, ...res.items]));
      setLastDoc(res.lastDoc);
      setHasMore(res.hasMore);
    } catch (err) {
      console.error('Failed to load media library:', err);
      toast.error('Could not load media library');
    } finally {
      setLoadingMedia(false);
    }
  }, [mediaFilter, lastDoc]);

  useEffect(() => {
    if (isOpen && activeMode === 'library') {
      loadMedia(true);
    }
  }, [isOpen, activeMode, mediaFilter]);

  // Filter items client-side by filename search
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return mediaItems;
    return mediaItems.filter((item) =>
      (item.fileName || '').toLowerCase().includes(q)
    );
  }, [mediaItems, searchQuery]);

  // Upload Image / GIF handler
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError('');
    const validation = validateMediaFile(file);
    if (!validation.valid) {
      setUploadError(validation.error);
      toast.error(validation.error);
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const uploaded = await uploadMediaToCloudinary(file, (pct) => {
        setUploadProgress(pct);
      });

      const saved = await saveMediaMetadata(uploaded);
      setMediaItems((prev) => [saved, ...prev]);

      toast.success(
        uploaded.mediaType === 'gif'
          ? 'Animated GIF uploaded to Media Library!'
          : 'Image uploaded to Media Library!'
      );

      if (selectionMode === 'url-only') {
        onInsertMedia({
          type: uploaded.mediaType,
          data: {
            url: uploaded.secureUrl,
            publicId: uploaded.publicId,
            mediaType: uploaded.mediaType,
          },
        });
        onClose();
      } else {
        setSelectedMedia(saved);
        setMediaConfig({
          alt: uploaded.fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
          caption: '',
          alignment: 'center',
          width: '100%',
        });
      }
    } catch (err) {
      const msg = err.message || 'Upload failed. Please try again.';
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleSelectItem = (item) => {
    if (selectionMode === 'url-only') {
      onInsertMedia({
        type: item.mediaType === 'gif' ? 'gif' : 'image',
        data: {
          url: item.secureUrl,
          publicId: item.publicId,
          mediaType: item.mediaType,
        },
      });
      onClose();
      return;
    }

    setSelectedMedia(item);
    setMediaConfig({
      alt: (item.fileName || '').replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
      caption: '',
      alignment: 'center',
      width: '100%',
    });
  };

  const handleConfirmInsertImageOrGif = () => {
    if (!selectedMedia?.secureUrl) return;
    const type = selectedMedia.mediaType === 'gif' ? 'gif' : 'image';

    onInsertMedia({
      type,
      data: {
        url: selectedMedia.secureUrl,
        publicId: selectedMedia.publicId || '',
        alt: sanitizeMediaText(mediaConfig.alt),
        caption: sanitizeMediaText(mediaConfig.caption),
        alignment: mediaConfig.alignment,
        width: mediaConfig.width,
        mediaType: type,
      },
    });
    onClose();
  };

  const handleCopyUrl = (item) => {
    navigator.clipboard.writeText(item.secureUrl).then(() => {
      setCopiedId(item.id);
      toast.success('Media URL copied!');
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleDeleteMedia = async (item) => {
    if (!window.confirm(`Remove "${item.fileName}" from the Media Library?`)) return;
    try {
      await deleteMediaMetadata(item.id);
      setMediaItems((prev) => prev.filter((m) => m.id !== item.id));
      if (selectedMedia?.id === item.id) {
        setSelectedMedia(null);
      }
      toast.success('Removed from Media Library');
    } catch (err) {
      toast.error('Delete failed: ' + err.message);
    }
  };

  // ── External Video Handlers ────────────────────────────────────────────────
  const parsedVideo = useMemo(
    () => parseVideoUrl(videoForm.originalUrl),
    [videoForm.originalUrl]
  );

  const handlePreviewVideo = () => {
    if (!parsedVideo.valid) {
      toast.error(parsedVideo.error);
      return;
    }
    setPreviewVideoData({
      ...videoForm,
      provider: parsedVideo.provider,
      embedUrl: parsedVideo.embedUrl,
    });
  };

  const handleSaveVideo = () => {
    if (!parsedVideo.valid) {
      toast.error(parsedVideo.error);
      return;
    }

    onInsertMedia({
      type: 'video',
      data: {
        originalUrl: parsedVideo.originalUrl,
        provider: parsedVideo.provider,
        embedUrl: parsedVideo.embedUrl,
        title: sanitizeMediaText(videoForm.title),
        posterUrl: videoForm.posterUrl.trim(),
        caption: sanitizeMediaText(videoForm.caption),
        aspectRatio: videoForm.aspectRatio,
        alignment: videoForm.alignment,
        controls: videoForm.controls,
        autoplay: videoForm.autoplay,
        muted: videoForm.muted,
        loop: videoForm.loop,
        fullscreen: videoForm.fullscreen,
      },
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="bg-bloom-dark border border-white/15 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-white">
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-white/10 bg-white/[0.02]">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-white">
              {selectionMode === 'url-only' ? 'Select Cover Media' : 'Media Library & Video Embeds'}
            </h2>
            {selectionMode === 'block' && (
              <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                <button
                  type="button"
                  onClick={() => setActiveMode('library')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeMode === 'library'
                      ? 'bg-bloom-primary text-bloom-dark shadow'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  <ImageIcon size={14} /> Media Library
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMode('video')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    activeMode === 'video'
                      ? 'bg-bloom-primary text-bloom-dark shadow'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  <Video size={14} /> Add Video URL
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeMode === 'library' ? (
            selectedMedia ? (
              /* ── Configure Selected Image / GIF Block ── */
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-bloom-blue">
                    Configure {selectedMedia.mediaType === 'gif' ? 'Animated GIF' : 'Image'} Block
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedMedia(null)}
                    className="text-xs text-gray-400 hover:text-white underline"
                  >
                    ← Choose Different Media
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-6 items-start">
                  <div className="rounded-xl overflow-hidden border border-white/10 bg-black/40 p-3 flex flex-col items-center">
                    <img
                      src={selectedMedia.secureUrl}
                      alt={mediaConfig.alt || 'Preview'}
                      className="max-h-72 w-auto rounded-lg object-contain"
                    />
                    <span className="mt-2 text-xs text-gray-400 truncate max-w-full">
                      {selectedMedia.fileName}
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                        Alt Text (Accessibility & SEO)
                      </label>
                      <input
                        type="text"
                        value={mediaConfig.alt}
                        onChange={(e) => setMediaConfig((p) => ({ ...p, alt: e.target.value }))}
                        placeholder="Describe the image or GIF..."
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-bloom-primary"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                        Caption (Optional)
                      </label>
                      <input
                        type="text"
                        value={mediaConfig.caption}
                        onChange={(e) => setMediaConfig((p) => ({ ...p, caption: e.target.value }))}
                        placeholder="Add a caption below the media..."
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-bloom-primary"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                          Alignment
                        </label>
                        <select
                          value={mediaConfig.alignment}
                          onChange={(e) => setMediaConfig((p) => ({ ...p, alignment: e.target.value }))}
                          className="w-full bg-bloom-dark border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-bloom-primary"
                        >
                          <option value="center">Center</option>
                          <option value="left">Left</option>
                          <option value="right">Right</option>
                          <option value="full">Full Width</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                          Width
                        </label>
                        <select
                          value={mediaConfig.width}
                          disabled={mediaConfig.alignment === 'full'}
                          onChange={(e) => setMediaConfig((p) => ({ ...p, width: e.target.value }))}
                          className="w-full bg-bloom-dark border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-bloom-primary disabled:opacity-40"
                        >
                          <option value="100%">100%</option>
                          <option value="75%">75%</option>
                          <option value="50%">50%</option>
                          <option value="25%">25%</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-3 flex gap-3">
                      <button
                        type="button"
                        onClick={handleConfirmInsertImageOrGif}
                        className="flex-1 bg-bloom-primary text-bloom-dark font-bold py-3 rounded-xl hover:bg-white transition-colors"
                      >
                        {editingMedia ? 'Update Media Block' : 'Insert into Article'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* ── Media Library Browser ── */
              <div className="space-y-5">
                {/* Upload & Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 cursor-pointer bg-bloom-primary text-bloom-dark font-bold px-4 py-2.5 rounded-xl hover:bg-white transition-colors text-xs sm:text-sm">
                      {uploading ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                      <span>{uploading ? `Uploading ${uploadProgress}%` : 'Upload Image / GIF'}</span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleFileUpload}
                        disabled={uploading}
                        className="hidden"
                      />
                    </label>
                    <span className="text-xs text-gray-400 hidden sm:inline">
                      JPG, PNG, WebP, or Animated GIF (max 10 MB)
                    </span>
                  </div>

                  {/* Filter Tabs + View Switch */}
                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                      {[
                        { key: 'all', label: 'All' },
                        { key: 'image', label: 'Images' },
                        { key: 'gif', label: 'GIFs' },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setMediaFilter(tab.key)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                            mediaFilter === tab.key
                              ? 'bg-white/15 text-white'
                              : 'text-gray-400 hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        title="Grid View"
                        className={`p-1.5 rounded-lg ${viewMode === 'grid' ? 'bg-white/15 text-white' : 'text-gray-400'}`}
                      >
                        <Grid size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        title="List View"
                        className={`p-1.5 rounded-lg ${viewMode === 'list' ? 'bg-white/15 text-white' : 'text-gray-400'}`}
                      >
                        <List size={15} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Upload Progress / Error */}
                {uploading && (
                  <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-bloom-primary h-full transition-all duration-200"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}

                {uploadError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                    <AlertCircle size={15} /> {uploadError}
                  </div>
                )}

                {/* Search Bar */}
                <div className="relative">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search uploaded media by filename..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-bloom-primary"
                  />
                </div>

                {/* Media Items */}
                {loadingMedia && mediaItems.length === 0 ? (
                  <div className="py-16 flex flex-col items-center justify-center text-gray-400">
                    <Loader2 size={28} className="animate-spin text-bloom-primary mb-2" />
                    <span className="text-sm">Loading media library...</span>
                  </div>
                ) : filteredItems.length === 0 ? (
                  <div className="py-14 text-center border border-dashed border-white/10 rounded-2xl text-gray-400">
                    <Film size={32} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No media found. Upload an image or animated GIF above.</p>
                  </div>
                ) : viewMode === 'grid' ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {filteredItems.map((item) => {
                      const dateStr = item.createdAt?.seconds
                        ? new Date(item.createdAt.seconds * 1000).toLocaleDateString()
                        : 'Recent';
                      return (
                        <div
                          key={item.id}
                          className="group bg-white/[0.03] border border-white/10 rounded-xl overflow-hidden hover:border-bloom-primary/50 transition-all flex flex-col"
                        >
                          <div className="relative aspect-square bg-black/40 overflow-hidden">
                            <img
                              src={item.secureUrl}
                              alt={item.fileName}
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                            <span
                              className={`absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                item.mediaType === 'gif'
                                  ? 'bg-purple-500/90 text-white'
                                  : 'bg-black/65 text-gray-200'
                              }`}
                            >
                              {item.mediaType === 'gif' ? 'GIF' : (item.format || 'IMG').toUpperCase()}
                            </span>
                          </div>

                          <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-white truncate" title={item.fileName}>
                                {item.fileName}
                              </p>
                              <p className="text-[10px] text-gray-400 mt-0.5">
                                {formatFileSize(item.fileSize)} • {dateStr}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => handleSelectItem(item)}
                                className="flex-1 bg-bloom-primary/20 hover:bg-bloom-primary text-bloom-primary hover:text-bloom-dark font-bold text-xs py-1.5 rounded-lg transition-colors"
                              >
                                Select
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyUrl(item)}
                                title="Copy URL"
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300"
                              >
                                {copiedId === item.id ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMedia(item)}
                                title="Delete"
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-400"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredItems.map((item) => {
                      const dateStr = item.createdAt?.seconds
                        ? new Date(item.createdAt.seconds * 1000).toLocaleDateString()
                        : 'Recent';
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4 p-3 rounded-xl bg-white/[0.03] border border-white/10 hover:border-bloom-primary/40"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={item.secureUrl}
                              alt={item.fileName}
                              loading="lazy"
                              className="w-12 h-12 rounded-lg object-cover shrink-0 bg-black/40"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">{item.fileName}</p>
                              <p className="text-xs text-gray-400">
                                {item.mediaType.toUpperCase()} • {formatFileSize(item.fileSize)} • {dateStr}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleSelectItem(item)}
                              className="px-3 py-1.5 rounded-lg bg-bloom-primary text-bloom-dark font-bold text-xs"
                            >
                              Select
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyUrl(item)}
                              className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-gray-300"
                            >
                              {copiedId === item.id ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMedia(item)}
                              className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 text-gray-400 hover:text-red-400"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {hasMore && (
                  <div className="pt-2 text-center">
                    <button
                      type="button"
                      onClick={() => loadMedia(false)}
                      disabled={loadingMedia}
                      className="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition-colors"
                    >
                      {loadingMedia ? 'Loading...' : 'Load More Media'}
                    </button>
                  </div>
                )}
              </div>
            )
          ) : (
            /* ── Add External Video URL Tab ── */
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-bloom-blue/10 border border-bloom-blue/20 text-xs text-blue-200">
                External URLs only (YouTube, Vimeo, Cloudflare Stream, or direct .mp4 / .webm links). Video files are not uploaded to Cloudinary or Firebase.
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-gray-300">Video URL *</label>
                  {videoForm.originalUrl.trim() && (
                    parsedVideo.valid ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                        <CheckCircle2 size={13} /> Provider: {parsedVideo.providerLabel}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-400">
                        <AlertCircle size={13} /> Unsupported URL
                      </span>
                    )
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={videoForm.originalUrl}
                    onChange={(e) => {
                      setVideoForm((p) => ({ ...p, originalUrl: e.target.value }));
                      setPreviewVideoData(null);
                    }}
                    placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/... or https://.../video.mp4"
                    className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-bloom-primary"
                  />
                  {videoForm.originalUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setVideoForm((p) => ({ ...p, originalUrl: '' }));
                        setPreviewVideoData(null);
                      }}
                      title="Clear / Replace URL"
                      className="px-3 rounded-xl bg-white/5 hover:bg-white/15 text-gray-300 text-xs font-semibold flex items-center gap-1"
                    >
                      <RefreshCw size={14} /> Clear
                    </button>
                  )}
                </div>
                {videoForm.originalUrl.trim() && !parsedVideo.valid && (
                  <p className="mt-1.5 text-xs text-red-400">{parsedVideo.error}</p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Video Title</label>
                  <input
                    type="text"
                    value={videoForm.title}
                    onChange={(e) => setVideoForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Q4 Underwriting Walkthrough"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-bloom-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Custom Poster / Thumbnail URL (Optional)
                  </label>
                  <input
                    type="url"
                    value={videoForm.posterUrl}
                    onChange={(e) => setVideoForm((p) => ({ ...p, posterUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-bloom-primary"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Caption (Optional)</label>
                  <input
                    type="text"
                    value={videoForm.caption}
                    onChange={(e) => setVideoForm((p) => ({ ...p, caption: e.target.value }))}
                    placeholder="Caption shown below video"
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-bloom-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Aspect Ratio</label>
                  <select
                    value={videoForm.aspectRatio}
                    onChange={(e) => setVideoForm((p) => ({ ...p, aspectRatio: e.target.value }))}
                    className="w-full bg-bloom-dark border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-bloom-primary"
                  >
                    <option value="16:9">16:9 (Widescreen)</option>
                    <option value="4:3">4:3 (Standard)</option>
                    <option value="21:9">21:9 (Ultrawide)</option>
                    <option value="1:1">1:1 (Square)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">Alignment</label>
                  <select
                    value={videoForm.alignment}
                    onChange={(e) => setVideoForm((p) => ({ ...p, alignment: e.target.value }))}
                    className="w-full bg-bloom-dark border border-white/10 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:border-bloom-primary"
                  >
                    <option value="center">Center</option>
                    <option value="left">Left</option>
                    <option value="right">Right</option>
                    <option value="full">Full Width</option>
                  </select>
                </div>
              </div>

              {/* Playback Settings */}
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                  Playback Settings
                </p>
                <div className="flex flex-wrap gap-5 text-xs">
                  {[
                    { key: 'controls', label: 'Show Controls' },
                    { key: 'fullscreen', label: 'Allow Fullscreen' },
                    { key: 'muted', label: 'Muted' },
                    { key: 'loop', label: 'Loop' },
                    { key: 'autoplay', label: 'Autoplay' },
                  ].map((opt) => (
                    <label key={opt.key} className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={videoForm[opt.key]}
                        onChange={(e) =>
                          setVideoForm((p) => ({ ...p, [opt.key]: e.target.checked }))
                        }
                        className="rounded border-white/20 bg-white/5 text-bloom-primary focus:ring-bloom-primary"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handlePreviewVideo}
                  disabled={!parsedVideo.valid}
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 font-bold text-sm transition-colors disabled:opacity-40"
                >
                  Preview Video
                </button>
                <button
                  type="button"
                  onClick={handleSaveVideo}
                  disabled={!parsedVideo.valid}
                  className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl bg-bloom-primary text-bloom-dark font-bold text-sm hover:bg-white transition-colors disabled:opacity-40"
                >
                  {editingMedia ? 'Update Video Block' : 'Save & Insert Video'}
                </button>
              </div>

              {/* Live Video Preview (uses same rendering logic as published blog) */}
              {previewVideoData && parsedVideo.valid && (
                <div className="pt-4 border-t border-white/10">
                  <p className="text-xs font-bold uppercase tracking-wider text-bloom-blue mb-2">
                    Live Editor Preview
                  </p>
                  <VideoPlayerBlock data={previewVideoData} isEditorPreview />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MediaLibraryModal;
