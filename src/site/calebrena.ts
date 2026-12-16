import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { getCollection } from '@/content';

export const CALEBRENA_PHASES = ['world-builder', 'transformation', 'world-breaker'] as const;
export type CalebrenaPhase = (typeof CALEBRENA_PHASES)[number];

export interface CalebrenaRule {
  id: string;
  kind: 'setup' | 'phase' | 'note' | 'term' | 'hand' | 'case';
  /** Set on phase steps and notes: the phase they belong to. */
  phase?: CalebrenaPhase;
  title: string;
  body: string;
}

export const calebrenaRules = (kind: CalebrenaRule['kind']) => getCollection<CalebrenaRule>('calebrena-rules').filter((rule) => rule.kind === kind);

/** Reads a duration token from the page (`--dur-cal-hit` and its kin), so script and CSS share one value, and gives 0 under reduced motion. */
export function tokenMs(el: Element, name: string): number {
  if (prefersReducedMotion()) return 0;
  const value = getComputedStyle(el).getPropertyValue(name).trim();
  const n = parseFloat(value);
  return Number.isFinite(n) ? (value.endsWith('ms') ? n : n * 1000) : 0;
}
