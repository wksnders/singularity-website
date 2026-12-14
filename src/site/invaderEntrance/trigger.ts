import { onBeforeUnmount, onMounted, type Ref } from 'vue';
import { prefersReducedMotion, viewHeight } from '@/composables/useMediaQuery';
import { savingData } from '@/composables/useZoomUpgrade';
import { router } from '@/router';
import { siteScrolling } from '@/site/glide';
import { heroOnStage } from './state';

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
/** Ms the warm-up is kept after the reader starts scrolling his page. */
const KEEP_MS = 20_000;
let keeping = 0;
/** Ms after the reader's input that a scroll counts as theirs. */
const INPUT_MS = 1000;
const READER_INPUTS = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;
let inputAt = -Infinity;
let stopRoutes: (() => void) | null = null;
/** Ms a click waits on an unfinished warm-up. */
const HOLD_MS = 400;
let holding = false;
let passing = false;
/** Asked for mid warm-up: else a reader who left and came back meanwhile has none. */
let again = false;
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

const onHisPage = (): boolean => {
  const route = router.currentRoute.value;
  return route.name === 'incursion' && route.params.aiId === 'invader';
};

const noteInput = () => {
  inputAt = performance.now();
};

const onScroll = () => {
  if (siteScrolling() || heroOnStage.value || performance.now() - inputAt > INPUT_MS || !onHisPage()) return;
  unwatch();
  keeping = window.setTimeout(letGo, KEEP_MS);
};

function unwatch(): void {
  window.removeEventListener('scroll', onScroll);
  for (const name of READER_INPUTS) window.removeEventListener(name, noteInput, { capture: true });
}

function stopKeeping(): void {
  unwatch();
  window.clearTimeout(keeping);
  stopRoutes?.();
  stopRoutes = null;
}

function letGo(): void {
  stopKeeping();
  if (!piles) stage?.release();
}

function keep(): void {
  stopKeeping();
  if (!onHisPage()) return letGo();
  inputAt = -Infinity;
  window.addEventListener('scroll', onScroll, { passive: true });
  for (const name of READER_INPUTS) window.addEventListener(name, noteInput, { capture: true, passive: true });
  /* afterEach runs before the next page's pile mounts. */
  stopRoutes = router.afterEach(() => window.setTimeout(() => piles || onHisPage() || letGo()));
}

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
    if (passing) return;
    const link = (event.target as Element | null)?.closest<HTMLElement>('.c-pile__link');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (holding) return event.preventDefault();
    const kind = entranceKind();
    const at = pile();
    if (!kind || !at || prefersReducedMotion() || document.hidden || slowLink()) return;
    if (!stage) return warm();
    event.preventDefault();
    if (stage.ready()) return stage.play(kind, at, event.timeStamp);
    holding = true;
    const s = stage;
    const held = new Promise((resolve) => window.setTimeout(resolve, HOLD_MS));
    void Promise.race([s.hurry().catch(() => undefined), held]).then(() => {
      holding = false;
      if (!link.isConnected) return;
      const now = pile();
      if (now && s.ready() && entranceKind() === kind && !document.hidden) return s.play(kind, now, event.timeStamp);
      passing = true;
      link.click();
      passing = false;
    });
  };

  onMounted(() => {
    piles += 1;
    stopKeeping();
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
    if (!piles) keep();
  });
}
