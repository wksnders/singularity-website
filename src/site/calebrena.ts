import type { ComponentPublicInstance } from 'vue';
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

/** A template ref's element: the element itself, or a single-root component's root. */
export const elOf = (c: Element | ComponentPublicInstance | null | undefined): HTMLElement | null =>
  c instanceof HTMLElement ? c : c && '$el' in c && c.$el instanceof HTMLElement ? c.$el : null;

/** Reads a duration token from the page (`--dur-cal-hit` and its kin), so script and CSS share one value, and gives 0 under reduced motion. */
export function tokenMs(el: Element, name: string): number {
  if (prefersReducedMotion()) return 0;
  const value = getComputedStyle(el).getPropertyValue(name).trim();
  const n = parseFloat(value);
  return Number.isFinite(n) ? (value.endsWith('ms') ? n : n * 1000) : 0;
}

/** Her god rays where they shine brighter than GodRays' own default: behind World Breaker in the bastion, and over the send-off. */
export const RAY_STRENGTH = { breaker: 0.12, sendoff: 0.1 } as const;

const TOKENS_PER_ROW = 4;
/** Her bastion tokens on her card's picture, in rows of up to TOKENS_PER_ROW: each row the indices of the tokens in it. */
export const tokenRows = (count: number): number[][] =>
  Array.from({ length: Math.ceil(count / TOKENS_PER_ROW) }, (_, row) =>
    Array.from({ length: Math.min(TOKENS_PER_ROW, count - row * TOKENS_PER_ROW) }, (_, j) => row * TOKENS_PER_ROW + j),
  );

/** Her phase demo's first turn: the Hand drawn at Assembly, by its printed key and its printed target, and your squad left to right, by printed card ID. */
export const PHASE_HAND = 'TI-071X';
const PHASE_HAND_TARGET: keyof typeof PICK_TARGET = 'highest-health';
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
/* Whom a Hand's printed target picks from a squad. */
const PICK_TARGET = {
  'highest-health': (squad: Character[]) => squad.reduce<Character | null>((best, c) => (!best || c.hp > best.hp ? c : best), null),
};
/** Whom the drawn Hand grips next turn. */
export const phaseGripped = PICK_TARGET[PHASE_HAND_TARGET](phaseSquad);
export const phaseStepTitle = (key: string) => calebrenaRules('phase').find((row) => row.id === `phase-world-builder-${key}`)?.title;

if (import.meta.env.DEV) {
  if (!phaseHandName) console.warn(`[calebrena phase] no Hand ${PHASE_HAND} in calebrena.hands`);
  if (phaseSquad.length !== PHASE_SQUAD.length) console.warn('[calebrena phase] a squad card ID is not in characters');
  for (const key of PHASE_STEPS) if (!phaseStepTitle(key)) console.warn(`[calebrena phase] no phase-world-builder-${key} row in calebrena-rules.json`);
}
