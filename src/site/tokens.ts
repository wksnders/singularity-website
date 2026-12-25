/* Web Animations and layout maths can't read var(): they take tokens.css values through these. */
const root = () => getComputedStyle(document.documentElement);

export const token = (name: string): string => root().getPropertyValue(name).trim();

/** --font-label 600's mean capital advance in em, for sizing a box to caps text by arithmetic: re-measure it if the face changes. */
export const LABEL_CAPS_ADVANCE = 0.53;

/** Ms, for a time token: a build rewrites `400ms` as `.4s`. */
export function tokenMs(name: string): number {
  const value = token(name);
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
}

/** Design px (rem × 16), for a px, rem or unitless token. */
export function tokenDesignPx(name: string): number {
  const value = token(name);
  return value.endsWith('rem') ? parseFloat(value) * 16 : parseFloat(value) || 0;
}

/** Real px, for a px, rem or unitless token. */
export function tokenPx(name: string): number {
  const value = token(name);
  return value.endsWith('rem') ? parseFloat(value) * parseFloat(root().fontSize) : parseFloat(value) || 0;
}
