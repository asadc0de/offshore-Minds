const darkLogos = import.meta.glob('../assets/AC/*.{webp,png}', { eager: true, import: 'default' });
const lightLogos = import.meta.glob('../assets/AC/light/*.{webp,png}', { eager: true, import: 'default' });

const DARK_TO_LIGHT_MAP = {};

Object.entries(darkLogos).forEach(([path, resolvedUrl]) => {
  const filename = path.split('/').pop();
  const lightPath = `../assets/AC/light/${filename}`;
  if (lightLogos[lightPath]) {
    DARK_TO_LIGHT_MAP[resolvedUrl] = lightLogos[lightPath];
  }
});

/**
 * Returns the recreated dark-ink variant of a white/light tool logo for Light Mode,
 * or the original logo if it already has full contrast on light backgrounds.
 */
export const getLightToolLogo = (logoUrl) => DARK_TO_LIGHT_MAP[logoUrl] || logoUrl;
