import { useState } from 'react';
import { Play, AlertCircle } from 'lucide-react';
import { getOptimizedImageUrl } from '../../utils/cloudinary';
import { parseVideoUrl, buildSafeEmbedSrc, sanitizeMediaText } from '../../utils/videoParser';
import defaultCover from '../../assets/cover.webp';

const getAlignmentClasses = (alignment = 'center') => {
  switch (alignment) {
    case 'left':
      return 'mr-auto ml-0 text-left';
    case 'right':
      return 'ml-auto mr-0 text-right';
    case 'full':
      return 'mx-auto w-full text-center';
    case 'center':
    default:
      return 'mx-auto text-center';
  }
};

const getWidthStyle = (width = '100%', alignment = 'center') => {
  if (alignment === 'full') return { width: '100%' };
  const validWidths = ['25%', '50%', '75%', '100%'];
  const w = validWidths.includes(width) ? width : '100%';
  return { width: w, maxWidth: '100%' };
};

const getAspectRatioClass = (aspectRatio = '16:9') => {
  switch (aspectRatio) {
    case '4:3':
      return 'aspect-[4/3]';
    case '1:1':
      return 'aspect-square';
    case '21:9':
      return 'aspect-[21/9]';
    case '16:9':
    default:
      return 'aspect-video';
  }
};

/**
 * Responsive Image Block with Cloudinary optimization and lazy loading.
 */
export const ResponsiveImageBlock = ({ data }) => {
  if (!data?.url) return null;

  const alt = sanitizeMediaText(data.alt || data.caption || 'Blog image');
  const caption = sanitizeMediaText(data.caption || '');
  const alignment = data.alignment || 'center';
  const width = data.width || '100%';

  const optimizedSrc = getOptimizedImageUrl(data.url, { mediaType: 'image' });
  const src480 = getOptimizedImageUrl(data.url, { width: 480, mediaType: 'image' });
  const src960 = getOptimizedImageUrl(data.url, { width: 960, mediaType: 'image' });
  const src1440 = getOptimizedImageUrl(data.url, { width: 1440, mediaType: 'image' });

  const isCloudinary = data.url.includes('res.cloudinary.com') && data.url.includes('/image/upload/');

  return (
    <figure
      className={`my-7 ${getAlignmentClasses(alignment)}`}
      style={getWidthStyle(width, alignment)}
    >
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-white/5 shadow-sm">
        <img
          src={optimizedSrc}
          srcSet={isCloudinary ? `${src480} 480w, ${src960} 960w, ${src1440} 1440w` : undefined}
          sizes={isCloudinary ? '(max-width: 640px) 100vw, (max-width: 1024px) 80vw, 900px' : undefined}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = defaultCover;
          }}
          className="w-full h-auto object-cover block"
        />
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 italic px-1">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

/**
 * Animated GIF Block — preserves original animation (no f_auto conversion).
 */
export const AnimatedGifBlock = ({ data }) => {
  if (!data?.url) return null;

  const alt = sanitizeMediaText(data.alt || data.caption || 'Animated GIF');
  const caption = sanitizeMediaText(data.caption || '');
  const alignment = data.alignment || 'center';
  const width = data.width || '100%';

  // Explicitly pass mediaType: 'gif' so getOptimizedImageUrl returns raw animated GIF URL
  const gifSrc = getOptimizedImageUrl(data.url, { mediaType: 'gif' });

  return (
    <figure
      className={`my-7 ${getAlignmentClasses(alignment)}`}
      style={getWidthStyle(width, alignment)}
    >
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-100 dark:bg-white/5 shadow-sm">
        <img
          src={gifSrc}
          alt={alt}
          loading="lazy"
          className="w-full h-auto block"
        />
        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-bold tracking-wider uppercase backdrop-blur-sm">
          GIF
        </span>
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 italic px-1">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

/**
 * External Video Player Block (YouTube, Vimeo, Cloudflare Stream, Direct MP4/WebM).
 * Strictly validates URLs before rendering any iframe or video element.
 * Supports lazy-loading via optional poster thumbnail facade or iframe loading="lazy".
 */
export const VideoPlayerBlock = ({ data, isEditorPreview = false }) => {
  const [activated, setActivated] = useState(false);

  const parsed = parseVideoUrl(data?.originalUrl || data?.embedUrl);
  if (!parsed.valid) {
    return (
      <div className="my-6 p-5 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center gap-3 text-red-400 text-sm">
        <AlertCircle size={18} className="shrink-0" />
        <span>Invalid or unsupported external video URL.</span>
      </div>
    );
  }

  const title = sanitizeMediaText(data?.title || `${parsed.providerLabel} Video`);
  const caption = sanitizeMediaText(data?.caption || '');
  const posterUrl = data?.posterUrl ? data.posterUrl.trim() : '';
  const aspectRatio = data?.aspectRatio || '16:9';
  const alignment = data?.alignment || 'center';
  const width = alignment === 'full' ? '100%' : (data?.width || '100%');

  const playback = {
    controls: data?.controls !== false,
    autoplay: isEditorPreview ? false : Boolean(data?.autoplay),
    muted: Boolean(data?.muted),
    loop: Boolean(data?.loop),
    fullscreen: data?.fullscreen !== false,
  };

  const embedSrc = parsed.isDirectVideo
    ? parsed.originalUrl
    : buildSafeEmbedSrc(parsed, {
        ...playback,
        autoplay: activated ? true : playback.autoplay,
      });

  const showPosterFacade = !parsed.isDirectVideo && posterUrl && !activated && !isEditorPreview;

  return (
    <figure
      className={`my-7 ${getAlignmentClasses(alignment)}`}
      style={getWidthStyle(width, alignment)}
    >
      <div
        className={`relative w-full ${getAspectRatioClass(aspectRatio)} overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-black shadow-md`}
      >
        {parsed.isDirectVideo ? (
          <video
            src={embedSrc}
            poster={posterUrl || undefined}
            controls={playback.controls}
            autoPlay={playback.autoplay}
            muted={playback.muted}
            loop={playback.loop}
            playsInline
            preload="metadata"
            controlsList={playback.fullscreen ? undefined : 'nofullscreen'}
            className="w-full h-full object-contain bg-black"
          >
            Your browser does not support HTML5 video playback.
          </video>
        ) : showPosterFacade ? (
          <button
            type="button"
            onClick={() => setActivated(true)}
            aria-label={`Play ${title}`}
            className="group relative w-full h-full block cursor-pointer focus:outline-none"
          >
            <img
              src={posterUrl}
              alt={title}
              loading="lazy"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/35 group-hover:bg-black/45 transition-colors flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-bloom-primary text-bloom-dark flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                <Play size={28} className="ml-1 fill-current" />
              </div>
            </div>
          </button>
        ) : (
          <iframe
            src={embedSrc}
            title={title}
            loading="lazy"
            allow={`accelerometer; ${playback.autoplay || activated ? 'autoplay; ' : ''}clipboard-write; encrypted-media; gyroscope; picture-in-picture${playback.fullscreen ? '; fullscreen' : ''}`}
            allowFullScreen={playback.fullscreen}
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        )}
      </div>

      {(title && data?.showTitle) || caption ? (
        <figcaption className="mt-2.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400 italic px-1">
          {caption || title}
        </figcaption>
      ) : null}
    </figure>
  );
};
