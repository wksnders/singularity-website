import { getCollection } from '@/content';

export const INVADER_PHASES = ['initialize', 'resistance', 'corruption', 'spread', 'eradication', 'update'] as const;
export type InvaderPhase = (typeof INVADER_PHASES)[number];

export interface InvaderRule {
  id: string;
  kind: 'setup' | 'phase' | 'term' | 'case';
  title: string;
  body: string;
}

export const invaderRules = (kind: InvaderRule['kind']) => getCollection<InvaderRule>('invader-rules').filter((rule) => rule.kind === kind);

export const invaderPhaseRules = (): InvaderRule[] => {
  const rules = invaderRules('phase');
  return INVADER_PHASES.map((phase) => {
    const rule = rules.find((row) => row.id === `phase-${phase}`);
    if (!rule) throw new Error(`[invader] no "phase-${phase}" in invader-rules.json`);
    return rule;
  });
};

export const invaderPhaseTitle = (phase: InvaderPhase): string => invaderPhaseRules()[INVADER_PHASES.indexOf(phase)].title;

export const deconstructorCountFor = (playerCount: number): number => playerCount - 1;

/** A step of the phase demo: a phase, or `next` for the turn after it. */
export type InvaderDemoStep = InvaderPhase | 'next';
export const INVADER_DEMO_STEPS: readonly InvaderDemoStep[] = [...INVADER_PHASES, 'next'];
export const demoStepOf = (step: InvaderDemoStep): number => INVADER_DEMO_STEPS.indexOf(step) + 1;

const NAMES_WHO_IS_ACTIVE: ReadonlySet<InvaderDemoStep> = new Set(['initialize', 'eradication', 'update']);

/** A key under `incursion.invader.phase.captions`, where a caption that names the active character has a variant for a Deconstructor and one for Invader. */
export const demoCaptionKey = (step: InvaderDemoStep, deconstructorCount: number): string =>
  NAMES_WHO_IS_ACTIVE.has(step) ? `${step}.${deconstructorCount > 0 ? 'deconstructor' : 'invader'}` : step;

/** `friendly` is set on a redacted part only, and is empty where the redaction deletes the words. */
export interface StoryPart {
  real: string;
  friendly?: string;
}

const MARKER = /\{([^{}|]+)\|([^{}|]*)\}/g;

/** Splits a text at its `{real|friendly}` markers. */
export function storyParts(text: string): StoryPart[] {
  const parts: StoryPart[] = [];
  let at = 0;
  for (const found of text.matchAll(MARKER)) {
    if (found.index > at) parts.push({ real: text.slice(at, found.index) });
    parts.push({ real: found[1], friendly: found[2] });
    at = found.index + found[0].length;
  }
  if (at < text.length) parts.push({ real: text.slice(at) });
  if (import.meta.env.DEV && parts.some((part) => part.friendly === undefined && /[{}|]/.test(part.real))) {
    throw new Error(`[invader story] malformed {real|friendly} marker in: ${text}`);
  }
  return parts;
}

export const realStory = (text: string): string => text.replace(MARKER, '$1');

export const invaderMotion = {
  typeStepMs: 16,
  typeLettersPerStep: 2,
  decipherStepMs: 55,
  binaryWaitMs: 350,
  binaryStepMs: 55,
  binaryCloseMs: 500,
  friendlyWaitMs: 500,
  friendlyWordMs: 160,
  friendlyStepMs: 35,
  storyReadMs: 265,
  demoStepMs: 2600,
  demoReadMs: 1200,
  demoWordMs: 260,
  demoEradicationMs: 13000,
  demoFillWaitMs: 350,
  demoZoomWaitMs: 700,
  stormGapMs: 1150,
  stormSecondMs: 340,
  stormQueue: 3,
  idleStrikeMinMs: 1700,
  idleStrikeMaxMs: 4300,
  idleStrikeQuietMs: 1600,
  flashWindowMs: 1000,
  flashesPerWindow: 3,
  glyphEveryPx: 70,
  beaconDegPerSecond: 150,
  beaconHoldMs: 150,
} as const;
