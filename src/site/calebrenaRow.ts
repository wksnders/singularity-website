import { UNDER_48EM } from '@/composables/useMediaQuery';
import { calebrena, calebrenaHeroArt, rogueAIById } from '@/data/universe';
import type { HandKey } from '@/data/universe';

/** Where each Hand's art sits over its letter block, in units of a 112-wide block: its width, how far right of centre, and how far it sinks below its box. */
export const HAND_PLACEMENT: Record<HandKey, { width: number; rightOfCentre: number; belowBox: number }> = {
  'TI-077X': { width: 114.5, rightOfCentre: 8, belowBox: 0 },
  'TI-075X': { width: 112.8, rightOfCentre: 2, belowBox: 13.9 },
  'TI-070X': { width: 92, rightOfCentre: -7, belowBox: 20 },
  'TI-076X': { width: 115.1, rightOfCentre: 1.9, belowBox: 5.7 },
  'TI-069X': { width: 110.5, rightOfCentre: 1.2, belowBox: 1.2 },
  'TI-074X': { width: 116.3, rightOfCentre: 4, belowBox: 4.8 },
  'TI-073X': { width: 105.6, rightOfCentre: -1.6, belowBox: 0.1 },
  'TI-072X': { width: 92.4, rightOfCentre: -0.2, belowBox: 0.4 },
  'TI-071X': { width: 107.6, rightOfCentre: 0.1, belowBox: -1.3 },
};

/* Her name as the hero spells it out, one letter to a seat. */
const letters = [...(rogueAIById('calebrena')?.name ?? '')];

/** Her Hands in seat order, as the rack and the flight seat them. */
export const SEATED_HANDS = calebrena.hands.flatMap((hand, i) => {
  const art = calebrenaHeroArt.hands.find((a) => a.painting === hand.key);
  /* A Hand with no hero art is left out rather than drawn with another's. */
  return art ? [{ ...hand, art, letter: letters[i] ?? '' }] : [];
});

/* Her ring of Hands on phones, in degrees (0° right, 90° down) and % of the ring's width, from C at the bottom left round to A at the bottom right, so no letter crosses another in flight. */
const RING_FROM = 110;
const RING_STEP = 360 / SEATED_HANDS.length;
const RING_RADIUS = 41;
/** A ring seat's width, in % of the ring's. */
export const RING_SEAT = 19;

/** Shared by the flight's seats, which land at rack size, and kept in step with RING_SEAT of a --width-cal-ring ring inside both --gutters on phones and .c-cal-bastion__seat's max-width wide. */
export const RACK_SEAT_SIZES = `${UNDER_48EM} min(calc((100vw - 2.5rem) * ${RING_SEAT / 100}), 4.4rem), 7rem`;

/** True where the bastion's stylesheet lays its rack out as a phone's ring, which it marks with --cal-rack-ring: 1. */
export const isRing = (rack: Element) => getComputedStyle(rack).getPropertyValue('--cal-rack-ring').trim() === '1';

/** Seat i's centre on the ring, in % of the ring's width from its top left. */
export function ringSeat(i: number) {
  const a = ((RING_FROM + RING_STEP * i) * Math.PI) / 180;
  return { x: 50 + RING_RADIUS * Math.cos(a), y: 50 + RING_RADIUS * Math.sin(a) };
}
