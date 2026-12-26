import { watch, type ObjectDirective } from 'vue';
import { pageHeld } from '@/composables/useChrome';

const moving = new Set<HTMLElement | SVGElement>();
const heldSections = new Set<Element>();

function setPlay(el: HTMLElement | SVGElement): void {
  if (pageHeld.value || [...heldSections].some((section) => section.contains(el))) el.style.setProperty('--play-idle', 'paused');
  else el.style.removeProperty('--play-idle');
}

watch(pageHeld, () => moving.forEach(setPlay));

/** Holds or releases every `v-hold-idle` element inside `section`, together, so parts that move in step stay in step. Release it before it unmounts. */
export function holdSection(section: Element, held: boolean): void {
  if (held) heldSections.add(section);
  else heldSections.delete(section);
  for (const el of moving) if (section.contains(el)) setPlay(el);
}

/** Pauses the animations on this element and inside it that take their play state from `--play-idle` (see tokens.css), while a desktop menu is open or `holdSection` holds a section around it. Put it as near to them as you can: everything inside is restyled at each hold and release. */
export const vHoldIdle: ObjectDirective<HTMLElement | SVGElement> = {
  mounted(el) {
    moving.add(el);
    setPlay(el);
  },
  unmounted(el) {
    moving.delete(el);
  },
};
