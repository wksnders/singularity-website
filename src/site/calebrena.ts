import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { getCollection } from '@/content';
import { calebrena, characters } from '@/data/universe';
import type { Character } from '@/data/types';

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

/** Her phase demo's first turn: the Hand drawn at Assembly, by its printed key, and your squad left to right, by printed card ID. */
export const PHASE_HAND = 'TI-071X';
export const PHASE_SQUAD = ['SC-008C-EN', 'SC-007C-EN', 'SC-009C-EN'] as const;

/* Her World Builder steps in order, each a caption key and the end of a `phase-world-builder-<key>` row id in calebrena-rules.json. */
export const PHASE_STEPS = ['initialize', 'grip', 'disassembly', 'assembly', 'update', 'escalation'] as const;

/** A step's key: one of PHASE_STEPS, `next` at the end, or empty before the first Play. */
export type PhaseStepKey = (typeof PHASE_STEPS)[number] | 'next' | '';

/** Where the drawn Hand is: hidden on the Hand stack, the stack lifted to draw it, in flight to your Hands, or landed there. */
export type Draw = 'stack' | 'lift' | 'flight' | 'landed';
export const DRAW_ORDER: Draw[] = ['stack', 'lift', 'flight', 'landed'];

export const phaseHandName = calebrena.hands.find((hand) => hand.key === PHASE_HAND)?.name ?? '';
const phaseSquad = PHASE_SQUAD.map((id) => characters.find((c) => c.cardId === id)).filter((c): c is Character => Boolean(c));
/** The squad member with the highest health, whom the drawn Hand grips next turn. */
export const phaseStrongest = phaseSquad.reduce<Character | null>((best, c) => (!best || c.hp > best.hp ? c : best), null);
export const phaseStepTitle = (key: string) => calebrenaRules('phase').find((row) => row.id === `phase-world-builder-${key}`)?.title;

if (import.meta.env.DEV) {
  if (!phaseHandName) console.warn(`[calebrena phase] no Hand ${PHASE_HAND} in calebrena.hands`);
  if (phaseSquad.length !== PHASE_SQUAD.length) console.warn('[calebrena phase] a squad card ID is not in characters');
  for (const key of PHASE_STEPS) if (!phaseStepTitle(key)) console.warn(`[calebrena phase] no phase-world-builder-${key} row in calebrena-rules.json`);
}
