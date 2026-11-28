/**
 * Strict External Video URL Parser, Validator, and Sanitizer
 * Supports: YouTube, Vimeo, Cloudflare Stream, Direct MP4, Direct WebM
 * Never allows arbitrary URLs into iframe elements.
 */

export const SUPPORTED_PROVIDERS = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  cloudflare: 'Cloudflare Stream',
  mp4: 'Direct MP4',
  webm: 'Direct WebM',
};

/**
 * Sanitize plain text fields (titles, captions, alt text) to strip HTML tags
 */
export const sanitizeMediaText = (str = '') => {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>]/g, '').trim();
};

/**
 * Validate and parse an external video URL.
 * Returns { valid: true, provider, providerLabel, videoId, embedUrl, originalUrl, isDirectVideo }
 * or { valid: false, error: string }
 */
export const parseVideoUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, error: 'Please enter a video URL.' };
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a video URL.' };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Invalid URL format. Please include https://' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, error: 'Only http:// and https:// video URLs are supported.' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const pathname = parsed.pathname;

  // 1. YouTube
  if (
    hostname === 'youtube.com' ||
    hostname === 'm.youtube.com' ||
    hostname === 'youtube-nocookie.com' ||
    hostname === 'youtu.be'
  ) {
    let videoId = null;

    if (hostname === 'youtu.be') {
      videoId = pathname.split('/').filter(Boolean)[0] || null;
    } else if (pathname.startsWith('/watch')) {
      videoId = parsed.searchParams.get('v');
    } else if (pathname.startsWith('/embed/')) {
      videoId = pathname.split('/embed/')[1]?.split('/')[0] || null;
    } else if (pathname.startsWith('/shorts/')) {
      videoId = pathname.split('/shorts/')[1]?.split('/')[0] || null;
    } else if (pathname.startsWith('/live/')) {
      videoId = pathname.split('/live/')[1]?.split('/')[0] || null;
    }

    // Standard YouTube IDs are 11 chars [A-Za-z0-9_-]
    if (!videoId || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
      return { valid: false, error: 'Could not extract a valid YouTube video ID from this URL.' };
    }

    return {
      valid: true,
      provider: 'youtube',
      providerLabel: SUPPORTED_PROVIDERS.youtube,
      videoId,
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
      originalUrl: trimmed,
      isDirectVideo: false,
    };
  }

  // 2. Vimeo
  if (hostname === 'vimeo.com' || hostname === 'player.vimeo.com') {
    let videoId = null;
    const segments = pathname.split('/').filter(Boolean);

    if (hostname === 'player.vimeo.com' && segments[0] === 'video') {
      videoId = segments[1] || null;
    } else {
      // Handle vimeo.com/123456 or vimeo.com/channels/staffpicks/123456
      const numericSegment = [...segments].reverse().find((s) => /^\d+$/.test(s));
      videoId = numericSegment || null;
    }

    if (!videoId || !/^\d{5,15}$/.test(videoId)) {
      return { valid: false, error: 'Could not extract a valid Vimeo video ID from this URL.' };
    }

    return {
      valid: true,
      provider: 'vimeo',
      providerLabel: SUPPORTED_PROVIDERS.vimeo,
      videoId,
      embedUrl: `https://player.vimeo.com/video/${videoId}`,
      originalUrl: trimmed,
      isDirectVideo: false,
    };
  }

  // 3. Cloudflare Stream
  // Formats:
  // - https://customer-<code >.cloudflarestream.com/<videoId>/iframe
  // - https://customer-<code >.cloudflarestream.com/<videoId>/watch
  // - https://watch.cloudflarestream.com/<videoId>
  // - https://iframe.videodelivery.net/<videoId>
  // - https://videodelivery.net/<videoId>
  if (
    hostname.endsWith('.cloudflarestream.com') ||
    hostname === 'watch.cloudflarestream.com' ||
    hostname === 'iframe.videodelivery.net' ||
    hostname === 'videodelivery.net'
  ) {
    const segments = pathname.split('/').filter(Boolean);
    const videoId = segments[0] || null;

    if (!videoId || !/^[A-Za-z0-9_-]{10,64}$/.test(videoId)) {
      return { valid: false, error: 'Could not extract a valid Cloudflare Stream video ID.' };
    }

    const embedHost = hostname.endsWith('.cloudflarestream.com')
      ? parsed.hostname
      : 'iframe.videodelivery.net';

    return {
      valid: true,
      provider: 'cloudflare',
      providerLabel: SUPPORTED_PROVIDERS.cloudflare,
      videoId,
      embedUrl: `https://${embedHost}/${videoId}/iframe`,
      originalUrl: trimmed,
      isDirectVideo: false,
    };
  }

  // 4. Direct MP4 / WebM URLs
  const lowerPath = pathname.toLowerCase();
  if (lowerPath.endsWith('.mp4')) {
    return {
      valid: true,
      provider: 'mp4',
      providerLabel: SUPPORTED_PROVIDERS.mp4,
      videoId: null,
      embedUrl: trimmed,
      originalUrl: trimmed,
      isDirectVideo: true,
    };
  }

  if (lowerPath.endsWith('.webm')) {
    return {
      valid: true,
      provider: 'webm',
      providerLabel: SUPPORTED_PROVIDERS.webm,
      videoId: null,
      embedUrl: trimmed,
      originalUrl: trimmed,
      isDirectVideo: true,
    };
  }

  return {
    valid: false,
    error: 'Unsupported video URL. Supported: YouTube, Vimeo, Cloudflare Stream, or direct .mp4 / .webm links.',
  };
};

/**
 * Build iframe src with safe playback parameters
 */
export const buildSafeEmbedSrc = (parsedVideo, playback = {}) => {
  if (!parsedVideo?.valid || parsedVideo.isDirectVideo) return '';

  const {
    controls = true,
    autoplay = false,
    muted = false,
    loop = false,
    fullscreen = true,
  } = playback;

  try {
    const url = new URL(parsedVideo.embedUrl);

    if (parsedVideo.provider === 'youtube') {
      url.searchParams.set('controls', controls ? '1' : '0');
      url.searchParams.set('autoplay', autoplay ? '1' : '0');
      url.searchParams.set('mute', muted ? '1' : '0');
      url.searchParams.set('fs', fullscreen ? '1' : '0');
      url.searchParams.set('rel', '0');
      if (loop && parsedVideo.videoId) {
        url.searchParams.set('loop', '1');
        url.searchParams.set('playlist', parsedVideo.videoId);
      }
    } else if (parsedVideo.provider === 'vimeo') {
      url.searchParams.set('controls', controls ? '1' : '0');
      url.searchParams.set('autoplay', autoplay ? '1' : '0');
      url.searchParams.set('muted', muted ? '1' : '0');
      url.searchParams.set('loop', loop ? '1' : '0');
    } else if (parsedVideo.provider === 'cloudflare') {
      url.searchParams.set('controls', controls ? 'true' : 'false');
      url.searchParams.set('autoplay', autoplay ? 'true' : 'false');
      url.searchParams.set('muted', muted ? 'true' : 'false');
      url.searchParams.set('loop', loop ? 'true' : 'false');
    }

    return url.toString();
  } catch {
    return parsedVideo.embedUrl;
  }
};
