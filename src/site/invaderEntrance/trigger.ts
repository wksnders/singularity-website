import { onBeforeUnmount, onMounted, type Ref } from 'vue';
import { prefersReducedMotion, viewHeight } from '@/composables/useMediaQuery';
import { savingData } from '@/composables/useZoomUpgrade';

export type EntranceKind = 'desktop' | 'phone';

/** `painting` is the one picture of Invader behind both big screens. */
export interface PileAtClick {
  root: HTMLElement;
  painting: HTMLElement;
}

/* InvaderPile's WIDE_QUERY: the desktop entrance needs the wide pile. */
const DESKTOP = '(min-width: 64em)';
/* InvaderHero's 45em: the phone entrance needs the hero without figures. */
const PHONE = '(max-width: 44.99em)';
/** Px: a phone on its side is shorter than this, and gets the plain navigation. */
const PHONE_MIN_HEIGHT = 480;

type Stage = typeof import('./stage');
let stage: Stage | null = null;
let warming = false;
/** Asked for mid warm-up: else a reader who left and came back meanwhile has none. */
let again = false;
/** At none, the warm-up's memory is let go once any run has ended. */
let piles = 0;

export function entranceKind(): EntranceKind | null {
  if (window.matchMedia(DESKTOP).matches) return 'desktop';
  if (window.matchMedia(PHONE).matches && viewHeight() >= PHONE_MIN_HEIGHT) return 'phone';
  return null;
}

const slowLink = (): boolean => {
  const type = (navigator as Navigator & { connection?: { effectiveType?: string } }).connection?.effectiveType;
  return savingData() || (type !== undefined && type !== '4g');
};

function warm(): void {
  if (warming) {
    again = true;
    return;
  }
  warming = true;
  import('./stage')
    .then((module) => {
      stage = module;
      return piles ? module.warm() : undefined;
    })
    .catch(() => undefined)
    .finally(() => {
      warming = false;
      if (again && piles) warm();
      again = false;
    });
}

/** The pile's link navigates as any link does until the entrance can play. */
export function useInvaderEntrance(root: Ref<HTMLElement | null>, pile: () => PileAtClick | null): void {
  let seen: IntersectionObserver | null = null;

  const onClick = (event: MouseEvent) => {
    const link = (event.target as Element | null)?.closest('.c-pile__link');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const kind = entranceKind();
    const at = pile();
    if (!kind || !at || prefersReducedMotion() || document.hidden || slowLink()) return;
    if (!stage?.ready()) return warm();
    event.preventDefault();
    stage.play(kind, at, event.timeStamp);
  };

  onMounted(() => {
    piles += 1;
    const el = root.value;
    if (!el) return;
    el.addEventListener('click', onClick, { capture: true });
    if (slowLink() || prefersReducedMotion()) return;
    seen = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting) || !entranceKind()) return;
      seen?.disconnect();
      warm();
    });
    seen.observe(el);
  });

  onBeforeUnmount(() => {
    seen?.disconnect();
    root.value?.removeEventListener('click', onClick, { capture: true });
    piles -= 1;
    if (!piles) stage?.release();
  });
}
