export { smoothstep as smooth } from '@/site/easing';

export const seg = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / Math.max(1e-6, b - a)));
export const inOut = (x: number) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2);
