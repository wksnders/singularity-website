import { shallowRef } from 'vue';

/** True while the entrance draws the hero's painting, which the hero then hides. */
export const heroOnStage = shallowRef(false);

/** Invader's hero, reported while it is mounted, for the entrance to land on. */
export const heroBoxes = shallowRef<{
  root: HTMLElement;
  /** Its painting. */
  scene: HTMLElement;
  /** In InvaderHero's FIGURES order, where face-high, words and first land. */
  figures: HTMLImageElement[];
  crowd: HTMLElement | null;
} | null>(null);
