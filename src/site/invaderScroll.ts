/* Pure: the previous state, the time and the randomness are passed in. */
import { smoothstep } from '@/site/easing';
import { invaderMotion } from '@/site/invader';

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const share = (value: number, from: number, to: number) => (value - from) / (to - from);

const SHADE = 0.55;
/** The hero's darkening, 0 to SHADE, once the page has slid `slid` px over it. */
export const heroShadeAt = (slid: number, heroHeight: number): number => (heroHeight > 0 ? clamp(slid / heroHeight) * SHADE : 0);

const TURN_FROM = 0.3;
const TURN_OVER = 0.4;
/** Which quote is at eye level, from 0, with a fraction while one turns over to the next. */
export function quoteAt(middles: number[], eye: number): number {
  const last = middles.length - 1;
  if (last < 1 || eye <= middles[0]) return 0;
  for (let i = 0; i < last; i++) {
    if (eye < middles[i + 1]) return i + smoothstep((share(eye, middles[i], middles[i + 1]) - TURN_FROM) / TURN_OVER);
  }
  return last;
}

/** How strongly item `i` shows while the page is at `at`: 1 at its own place, 0 half way to the next, as `at` turns from one to another. */
export const holdAt = (i: number, at: number): number => smoothstep(1 - 2 * Math.abs(at - i));

export const FULL_CIPHER = 13;
const PLAIN_AT = 0.62;
const CIPHER_OVER = 0.38;
/** The letter shift a quote should have: 0 once its middle reaches PLAIN_AT of the window, FULL_CIPHER at the window's foot. */
export const cipherAt = (middle: number, viewHeight: number): number => Math.round(clamp((middle / viewHeight - PLAIN_AT) / CIPHER_OVER) * FULL_CIPHER);

const STARTS_ON = 0.04;
const STARTS_OFF = 0.02;
/** Once started it stays so until the scroll is back under STARTS_OFF, so a small scroll at the threshold does not flicker. */
const hasStarted = (progress: number, had: boolean): boolean => progress > (had ? STARTS_OFF : STARTS_ON);

export interface ResearchOutcome {
  allyHit: boolean;
  allyFlash: boolean;
  broken: boolean;
  deconstructorHot: boolean;
  invaderHit: boolean;
  invaderFlash: boolean;
  /** How far along the strand the damage is, 0 to 1, or null when it is not travelling. */
  travel: number | null;
}

/** Where along the strand a Deconstructor breaks it: the same place as invaderSparks.json and InvaderRecoveredResearch's --cut. */
const BREAK_AT = 0.47;
const TRAVEL_FROM = 0.1;
const BROKEN_FROM = 0.45;
const HOT_TO = 0.6;
const INVADER_FROM = 0.5;
const FLASH = { ally: 0.18, invader: 0.62 };

const RESEARCH_FROM = 0.92;
const RESEARCH_OVER = 0.62;
/** 0 to 1 as the row of cards rises through the window, from its middle low in it to its middle in the upper third. */
export const researchProgressAt = (middle: number, viewHeight: number): number => clamp((viewHeight * RESEARCH_FROM - middle) / (viewHeight * RESEARCH_OVER));

const WRITE_FROM = 0.8;
/** The research notes type out once their heading's top rises past WRITE_FROM of the window, and stop only once it drops back below the window. */
export const researchWritingAt = (headingTop: number, viewHeight: number, was: boolean): boolean => headingTop < viewHeight * (was ? 1 : WRITE_FROM);

export function researchOutcomeAt(progress: number, deconstructorCount: number, allyWasHit = false): ResearchOutcome {
  const guarded = deconstructorCount > 0;
  const trip = share(progress, TRAVEL_FROM, guarded ? BROKEN_FROM : INVADER_FROM);
  const allyHit = hasStarted(progress, allyWasHit);
  const broken = guarded && progress >= BROKEN_FROM;
  const invaderHit = !guarded && progress >= INVADER_FROM;
  return {
    allyHit,
    allyFlash: allyHit && progress < FLASH.ally,
    broken,
    deconstructorHot: broken && progress < HOT_TO,
    invaderHit,
    invaderFlash: invaderHit && progress < FLASH.invader,
    travel: trip > 0 && trip < 1 ? trip * (guarded ? BREAK_AT : 1) : null,
  };
}

/** `lifted` waits until the words have had time to land and the story has been read past its middle. */
export type StoryStage = 'barred' | 'corrected' | 'lifted';

const STORY_REACHED = 0.72;

export function storyStageAt(
  previous: StoryStage,
  box: { top: number; bottom: number },
  viewHeight: number,
  hasHadTime: boolean,
  atPageBottom: boolean,
): StoryStage {
  if (box.bottom < 0 || box.top > viewHeight) return 'barred';
  if (previous === 'barred') return box.top < viewHeight * STORY_REACHED ? 'corrected' : 'barred';
  const read = (box.top + box.bottom) / 2 < viewHeight / 2 || atPageBottom;
  return previous === 'lifted' || (read && hasHadTime) ? 'lifted' : 'corrected';
}

/** Places that strike together, `delayMs` from now. */
export interface Volley {
  delayMs: number;
  places: number[];
}

export interface StrikePlan {
  /** The scene's middle as a fraction of the window, 0 at its foot; null before the first reading. */
  position: number | null;
  due: number;
  lastStormAt: number;
  idleAt: number;
  /** When each volley of the last flashWindowMs fires. */
  flashes: number[];
  volleys: Volley[];
  /** When to plan again if nothing scrolls. */
  wakeAt: number;
}

export const NO_STRIKES: StrikePlan = { position: null, due: 0, lastStormAt: -Infinity, idleAt: Infinity, flashes: [], volleys: [], wakeAt: Infinity };

const STORM_LINES = [0.2, 0.5, 0.8];
const SECOND_STRIKE_SHARE = 0.6;

/** Must never plan more than flashesPerWindow volleys in any flashWindowMs. */
export function planStrikes(previous: StrikePlan, input: { now: number; position: number; onScreen: boolean; places: number }, random: () => number): StrikePlan {
  const { stormGapMs, stormSecondMs, stormQueue, idleStrikeMinMs, idleStrikeMaxMs, idleStrikeQuietMs, flashWindowMs, flashesPerWindow } = invaderMotion;
  const { now, position, onScreen, places } = input;
  if (!onScreen) return { ...NO_STRIKES, position, lastStormAt: previous.lastStormAt, flashes: previous.flashes };

  const nextIdle = () => now + idleStrikeMinMs + random() * (idleStrikeMaxMs - idleStrikeMinMs);
  const was = previous.position;
  const crossed = was === null ? 0 : STORM_LINES.filter((line) => was < line !== position < line).length;
  let due = Math.min(stormQueue, previous.due + crossed);
  let { lastStormAt } = previous;
  let idleAt = Number.isFinite(previous.idleAt) ? previous.idleAt : nextIdle();
  const wanted: Volley[] = [];
  const all = Array.from({ length: places }, (_, i) => i);

  if (due > 0 && now >= lastStormAt + stormGapMs) {
    due -= 1;
    lastStormAt = now;
    wanted.push({ delayMs: 0, places: all }, { delayMs: stormSecondMs, places: all.filter(() => random() < SECOND_STRIKE_SHARE) });
  } else if (now >= idleAt) {
    if (now - lastStormAt > idleStrikeQuietMs) wanted.push({ delayMs: 0, places: [Math.floor(random() * places)] });
    idleAt = nextIdle();
  }

  const flashes = previous.flashes.filter((at) => at > now - flashWindowMs);
  const volleys = wanted.filter((volley) => {
    const at = now + volley.delayMs;
    if (flashes.filter((other) => Math.abs(other - at) < flashWindowMs).length >= flashesPerWindow) return false;
    flashes.push(at);
    return true;
  });
  return { position, due, lastStormAt, idleAt, flashes, volleys, wakeAt: due > 0 ? Math.min(idleAt, lastStormAt + stormGapMs) : idleAt };
}
