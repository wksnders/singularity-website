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

/** Her Hands in seat order, each with its hero art, matched by key, and the letter on its block, as the rack and the flight seat them. */
export const SEATED_HANDS = calebrena.hands.flatMap((hand, i) => {
  const art = calebrenaHeroArt.hands.find((a) => a.painting === hand.key);
  /* A Hand with no hero art is left out rather than drawn with another's. */
  return art ? [{ ...hand, art, letter: letters[i] ?? '' }] : [];
});

/** The rack seats' image sizes, shared by the flight's seats since they land at the rack's size, and kept in step with .c-cal-bastion__seat's max-width, wide and on phones. */
export const RACK_SEAT_SIZES = '(max-width: 47.99em) 5.5rem, 7rem';
