import { nextTick } from 'vue';
import '@/styles/entrance.css';
import { bossFigure, bossPainting, bosses } from '@/data/universe';
import { router } from '@/router';
import { jumpTo, siteScrolling } from '@/site/glide';
import { pageScale } from '@/site/pageScale';
import { asset, to } from '@/site/links';
import edgeDown from '@/assets/masks/pixel-edge-down.svg?url';
import edgeLeft from '@/assets/masks/pixel-edge-left.svg?url';
import { verticalGradient } from './canvas';
import { cadence } from './cadence';
import { copyPile } from './clone';
import { inOut, seg, smooth } from './ease';
import { ART, FIGURE } from './sizes';
import { palette, rgba, type Rgb } from './palette';
import { createPlayer, type Figures, type HeroEnd } from './player';
import { codeArt, codeFamily, codeFontLoaded, flightArt } from './tentacles';
import { apply, prepare, type PoseTable } from './poses';
import desktopPoses from './poses-desktop.json?url';
import phonePoses from './poses-phone.json?url';
import { heroBoxes, heroOnStage } from './state';
import FieldWorker from './field.worker?worker';
import { buildThreadsGl, type ThreadsGl } from './threadsGl';
import { computeField, drawThreads, numbers, THREAD_LOOK, threadsFrom, timeOrder, type Field, type Threads } from './threads';
import { entranceKind, type EntranceKind, type PileAtClick } from './trigger';

/* Every pose depends only on played ms since the click, so a run can be held anywhere. */

/** His face in painting px, which the background is placed by and grows about. */
const FACE = { x: 907, y: 1274 };
/** The reference windows, with `cover` in window px per painting px. */
const REFERENCE = {
  desktop: { w: 1440, h: 900, cover: 0.7725, face: { x: 0.4824, y: 0.6967 } },
  phone: { w: 390, h: 844, cover: 0.42, face: { x: 0.5128, y: 0.5806 } },
};
/** The site header's height in the desktop reference, px, which its layout leaves out. */
const HEADER_PX = 64;
/** Px: --nav-height is 4rem, and above 1440 px the page scale enlarges a rem. */
const headerPx = () => HEADER_PX * pageScale.value;
/** How much larger he grows, about his face, between filling the window and sitting back. */
const COMING_ON = 0.035;

/** Played ms are reference ms × `f` × this, except SETTLE, which skips `f`. */
const PLAYED = 4 / 3;
/** Reference ms, but for `block` in painting px and `sink.px` in reference-window px. */
const TIMES = {
  desktop: { f: 1, back: [0, 900], sink: { px: 7, at: 470 }, block: 44 },
  phone: { f: 0.94, back: [80, 980], sink: { px: 4.2, at: 550 }, block: 52 },
} as const;
const GROWN = 650;
const SECOND_HALF = 2030;
const TOTAL = 3430;
const SETTLE = 140;
const SINK_SPREAD = 190;

/** Ms in which input does not end a run (a double-click's second click). */
const DEAF_MS = 400;
/** Keys that end a run. */
const SKIP_KEYS = new Set(['Escape', 'Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End']);
/** Wall ms the second half waits for the landing to be measured before it gives up. */
const LANDING_WAIT_MS = 1000;
/** Wall ms past the end before the stage is removed whatever happened. */
const WATCHDOG_MS = 3000;
/** Wall ms the landing waits for the hero's own painting to decode. */
const DECODE_CAP_MS = 1500;
/** Device px per canvas, at most. */
const CANVAS_AREA_CAP = 2560 * 1600;
/** Ms: entrance.css's --dur-2 fade, plus a frame. */
const fadeMs = () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dur-2')) || 200) + 20;

type Rect = [number, number, number, number];
interface Place {
  s: number;
  x: number;
  y: number;
}

const invaderId = bosses.find((boss) => boss.id === 'invader')?.cardId ?? '';
/** Neither file is in `pictureSources`: `large` is uploaded on its own. */
const ARTWORK = {
  ladderTop: bossPainting(invaderId, 1920, 'avif'),
  large: bossPainting(invaderId, 3200, 'avif'),
  plain: bossPainting(invaderId, 960),
};
/** Device px: above this drawn width at full cover, the 3200 file loads first. */
const LARGE_ABOVE = 2200;
const EYES_LIT = '/incursions/invader-eyes-lit-960.webp';
const FACE_FILE = '/incursions/invader-monitor-face-272.webp';

let artwork: HTMLImageElement | HTMLCanvasElement | null = null;
/** The painting's eyes alone, lit, at half its size: screened over it. */
let eyesLit: HTMLImageElement | HTMLCanvasElement | null = null;
let poses: { kind: EntranceKind; table: PoseTable; sample: ReturnType<typeof prepare> } | null = null;
let figureFiles: Figures | null = null;
const deconstructorId = bosses.find((boss) => boss.id === 'deconstructor')?.cardId ?? '';
/** The words monitor's corner on its stage, in stage units. */
const WORDS_AT = { desktop: [6, 110], phone: [0, 476] };
const THREADS: Record<
  EntranceKind,
  {
    /** Window px. */
    cell: number;
    /** How fine the threads are against the desktop's. */
    fine: number;
    /** Threads' clock ms when the furthest thread arrives. */
    vein: number;
    /** Threads' clock ms when the last cell goes. */
    total: number;
    /** Ms a cell waits per cell of distance. */
    fill: number;
    /** Reference ms at which the threads' clock starts. */
    delay: number;
    /** Reference ms after SECOND_HALF at which the veins' clock starts. */
    veinsAt: number;
  }
> = {
  desktop: { cell: 6, fine: 1, vein: 640, total: 1060, fill: 4.6, delay: 120, veinsAt: 870 },
  phone: { cell: 4, fine: 0.6, vein: 540, total: 860, fill: 5.4, delay: 112.8, veinsAt: 540 },
};
/** How much faster than the reference clock the second half's veins run. */
const VEINS_PACE = 2.4;
/** How far the new page may move under the stage before it counts as the reader scrolling. */
const SCROLL_SLACK_PX = 48;
/** How much faster than the reference clock the first half's threads run. */
const THREADS_PACE = 1.15;
let warmed = false;
let fieldWorker: Worker | null = null;
/** Null where WebGL 2 cannot draw. */
let warmThreads: ThreadsGl | null = null;
let fieldJobs = 0;
let preparing: Promise<void> | null = null;
let running = false;
let preparedKind: EntranceKind | null = null;
/** The hero's edge for the kind warmed up for, the file its CSS masks it with, decoded. */
let edge: HTMLImageElement | null = null;

function load(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = 'async';
  img.src = asset(src);
  return img.decode().then(() => img);
}

const idle = (fn: () => void) => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 1000 }) : window.setTimeout(fn));
const pausing = new Set<() => void>();
let hurried = false;
const pause = () =>
  hurried
    ? Promise.resolve()
    : new Promise<void>((done) => {
        pausing.add(done);
        idle(() => {
          pausing.delete(done);
          done();
        });
      });

/** Kept for the page's life. */
const prepared: Partial<Record<EntranceKind, { table: PoseTable; sample: ReturnType<typeof prepare> }>> = {};

function copyOf(img: HTMLImageElement): HTMLImageElement | HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img;
  ctx.drawImage(img, 0, 0);
  return canvas;
}

/** The stage's window px and its canvases' px per window px. */
function stageSize() {
  const { w } = viewport();
  /* A fixed stage is as tall as the visible window, not the layout viewport. */
  const h = Math.max(viewport().h, window.innerHeight);
  return { w, h, d: Math.min(window.devicePixelRatio || 1, Math.sqrt(CANVAS_AREA_CAP / (w * h))) };
}

function viewport() {
  const el = document.documentElement;
  return { w: el.clientWidth, h: el.clientHeight };
}

function cover(kind: EntranceKind, w: number, h: number): Place {
  const ref = REFERENCE[kind];
  const s = ref.cover * Math.max(w / ref.w, h / ref.h);
  return {
    s,
    x: Math.min(0, Math.max(w - ART.w * s, ref.face.x * w - s * FACE.x)),
    y: Math.min(0, Math.max(h - ART.h * s, ref.face.y * h - s * FACE.y)),
  };
}

export function warm(): Promise<void> {
  releaseWanted = false;
  const kind = entranceKind() ?? 'desktop';
  if (preparing && preparedKind === kind) return preparing;
  warmed = false;
  preparedKind = kind;
  const { w, h } = viewport();
  const big = ART.w * cover(kind, w, h).s * (window.devicePixelRatio || 1) > LARGE_ABOVE;
  const chain = big ? [ARTWORK.large, ARTWORK.ladderTop, ARTWORK.plain] : [ARTWORK.ladderTop, ARTWORK.plain];
  const painting = chain.slice(1).reduce((got, next) => got.catch(() => load(next)), load(chain[0]));
  const figure = (variant: string) => load(bossFigure(deconstructorId, 960, 'avif', variant)).catch(() => load(bossFigure(deconstructorId, 960, 'webp', variant)));
  const known = prepared[kind];
  const table = known ? Promise.resolve(known.table) : fetch(kind === 'desktop' ? desktopPoses : phonePoses).then((r) => (r.ok ? (r.json() as Promise<PoseTable>) : Promise.reject(new Error(r.statusText))));
  const promise = Promise.all([
    import('@/views/IncursionView.vue'),
    painting,
    table,
    figure('alone'),
    figure('heap'),
    load(EYES_LIT),
    load(FACE_FILE),
    loadMatte(kind === 'desktop' ? edgeLeft : edgeDown),
  ])
    .then(async ([, img, tbl, alone, heapImg, eyes, face, matte]) => {
      const stale = () => preparing !== promise;
      if (stale()) return;
      if (!running) close(artwork, eyesLit, figureFiles?.art.alone, figureFiles?.art.heap, figureFiles?.flight?.code, figureFiles?.flight?.glow, figureFiles?.flight?.shade);
      artwork = copyOf(img);
      eyesLit = copyOf(eyes);
      edge = matte;
      figureFiles = { alone, heap: heapImg, heapUrl: heapImg.src, face, art: { alone: copyOf(alone), heap: copyOf(heapImg) }, flight: null };
      if (!prepared[kind]) {
        await pause();
        if (stale()) return;
        prepared[kind] = { table: tbl, sample: prepare(tbl) };
      }
      poses = { kind, ...(prepared[kind] as NonNullable<(typeof prepared)[EntranceKind]>) };
      await pause();
      if (stale()) return;
      warmFieldWorker(kind, poses.table);
      if (!warmThreads?.live()) {
        const { w, h, d } = stageSize();
        const canvases = strandCanvases();
        canvases.forEach((c, i) => {
          c.width = Math.round(w * d * STRAND_SIZES[i]);
          c.height = Math.round(h * d * STRAND_SIZES[i]);
        });
        const threads = await buildThreadsGl(canvases, pause);
        if (stale()) return letGo(threads, null);
        warmThreads = threads;
      }
      if (kind === 'desktop') {
        await pause();
        if (stale()) return;
        const files = figureFiles;
        if (!files) return;
        const colours = palette();
        const family = getComputedStyle(document.documentElement).getPropertyValue('--font-faction').trim();
        const drawn = codeFamily(family);
        files.flight = flightArt(colours, drawn);
        if (drawn !== family)
          void codeFontLoaded(family).then(() =>
            idle(() => {
              const flight = files.flight;
              if (figureFiles !== files || !flight || codeFamily(family) !== family) return;
              files.flight = { ...flight, code: codeArt(colours, family) };
              if (!running) close(flight.code);
            }),
          );
      }
      warmed = true;
    });
  promise.catch(() => {
    if (preparing === promise) preparing = null;
  });
  preparing = promise;
  return promise;
}

/** The threads' glow and bright tips, then their dark core. */
const STRAND_SIZES = [0.5, 0.5, 1];
const strandCanvases = () =>
  [0, 1, 2].map(() => {
    const c = document.createElement('canvas');
    c.className = 'c-entrance__canvas';
    c.width = c.height = 1;
    return c;
  }) as [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];

function warmFieldWorker(kind: EntranceKind, table: PoseTable) {
  if (!fieldWorker && typeof Worker === 'function') {
    try {
      fieldWorker = new FieldWorker();
    } catch {
      fieldWorker = null;
    }
  }
  const { cell, vein, total, fill } = THREADS.desktop;
  fieldWorker?.postMessage({ kind, grown: table.threads });
  fieldWorker?.postMessage({ id: -1, kind, args: { w: cell * 16, h: cell * 16, from: [0, 0], cell, scale: 1, vein, total, fill } });
}

export function hurry(): Promise<void> {
  hurried = true;
  pausing.forEach((done) => done());
  pausing.clear();
  const promise = warm();
  void promise.catch(() => undefined).then(() => (hurried = false));
  return promise;
}

export const ready = (): boolean => warmed && !running && poses?.kind === entranceKind();

/** Set when the reader leaves mid-run, to let the warm-up go once the run ends. */
let releaseWanted = false;

/** A copy holds its pixels until its canvas is emptied. */
const close = (...images: unknown[]) =>
  images.forEach((image) => {
    if (image instanceof HTMLCanvasElement) image.width = image.height = 0;
  });

/** Ms to wait before giving a context back, which waits on a busy graphics card. */
const SETTLE_MS = 1000;

function letGo(threads: ThreadsGl | null, worker: Worker | null) {
  const steps = [() => worker?.terminate(), ...[0, 1, 2].map((layer) => () => threads?.dispose(layer))];
  const next = () => {
    steps.shift()?.();
    if (steps.length) idle(next);
  };
  window.setTimeout(() => idle(next), SETTLE_MS);
}

export function release(): void {
  releaseWanted = true;
  if (running) return;
  releaseWanted = false;
  /* A warm-up still on its way finds it is stale and lets go of what it made. */
  preparing = null;
  preparedKind = null;
  warmed = false;
  close(artwork, eyesLit, figureFiles?.art.alone, figureFiles?.art.heap, figureFiles?.flight?.code, figureFiles?.flight?.glow, figureFiles?.flight?.shade);
  artwork = eyesLit = edge = null;
  figureFiles = null;
  letGo(warmThreads, fieldWorker);
  warmThreads = null;
  fieldWorker = null;
}

function stopped(): void {
  running = false;
  if (releaseWanted) idle(() => releaseWanted && release());
}

function comeOn(p: Place, by: number): Place {
  const s = p.s * (1 + by);
  return { s, x: p.x + (p.s - s) * FACE.x, y: p.y + (p.s - s) * FACE.y };
}

function between(a: Place, b: Place, r: number): Place {
  const s = a.s * (b.s / a.s) ** r;
  const k = Math.abs(b.s - a.s) < 1e-9 ? r : (s - a.s) / (b.s - a.s);
  return { s, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

/**
 * Adds, in `order`, what has come since, and says whether anything did.
 * @param reset Called when time runs back, in a development seek.
 */
function inTurn(times: Float32Array, order: Uint32Array, reset: () => void, add: (i: number) => void): (now: number) => boolean {
  let done = 0;
  let last = -Infinity;
  return (now) => {
    let changed = false;
    if (now < last) {
      changed = done > 0;
      done = 0;
      reset();
    }
    last = now;
    while (done < order.length && times[order[done]] <= now) {
      add(order[done++]);
      changed = true;
    }
    return changed;
  };
}

interface Landing {
  place: Place;
  win: Rect;
  /** The hero's edge, drawn once at its landed size. */
  matte: HTMLCanvasElement;
  scrims: { rect: Rect; gradient: (ctx: CanvasRenderingContext2D) => CanvasGradient }[];
  end: HeroEnd;
  img: HTMLImageElement | null;
}

const maskOf = (el: Element) => {
  const style = getComputedStyle(el) as CSSStyleDeclaration & { webkitMaskImage?: string };
  return style.maskImage && style.maskImage !== 'none' ? style.maskImage : style.webkitMaskImage ?? 'none';
};

/** Keeps the SVG's width and height, without which some browsers do not draw it to a canvas. */
function loadMatte(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img);
}

function objectPosition(img: HTMLImageElement | null): [number, number] {
  const parts = (img ? getComputedStyle(img).objectPosition : '50% 50%').split(/\s+/);
  const share = (v: string | undefined) => (v?.endsWith('%') ? parseFloat(v) / 100 : 0.5);
  return [share(parts[0]), share(parts[1])];
}

function measureLanding(): Landing | null {
  const boxes = heroBoxes.value;
  if (!boxes) return null;
  const { root, scene, figures, crowd } = boxes;
  const box = scene.getBoundingClientRect();
  const img = scene.querySelector('img');
  const [px, py] = objectPosition(img);
  const s = Math.max(box.width / ART.w, box.height / ART.h);
  const place = { s, x: box.left + (box.width - ART.w * s) * px, y: box.top + (box.height - ART.h * s) * py };
  if (!edge) return null;
  const r = root.getBoundingClientRect();
  const scrims = (['::before', '::after'] as const).flatMap((pseudo) => {
    const ps = getComputedStyle(root, pseudo);
    if (ps.display === 'none' || ps.content === 'none') return [];
    const top = r.top + (parseFloat(ps.top) || 0);
    const rect: Rect = [r.left, top, r.right, top + (parseFloat(ps.height) || r.height)];
    const gradient = verticalGradient(ps.backgroundImage, rect);
    if (!gradient && import.meta.env.DEV) console.warn(`entrance: the hero's ${pseudo} scrim could not be read`, ps.backgroundImage);
    return gradient ? [{ rect, gradient }] : [];
  });
  const crowdBox = crowd?.getBoundingClientRect();
  const crowdStop = crowd ? parseFloat(/\s([\d.]+)%/.exec(maskOf(crowd))?.[1] ?? '86') / 100 : 0.86;
  const figurePlace = (fig: HTMLImageElement | undefined): [number, number, number, number, number, number] => {
    const b = fig?.getBoundingClientRect();
    return b && b.width ? [b.width / FIGURE.w, 0, 0, b.height / FIGURE.h, b.left, b.top] : [0, 0, 0, 0, 0, 0];
  };
  const end: HeroEnd = {
    figures: { 'face-high': figurePlace(figures[0]), words: figurePlace(figures[1]), first: figurePlace(figures[2]) },
    backFade: figures[0] ? maskOf(figures[0]) : 'none',
    ground: crowdBox ? [crowdBox.top + crowdBox.height * crowdStop, crowdBox.bottom] : [Infinity, Infinity],
  };
  const svg = edge;
  const matte = document.createElement('canvas');
  const sharp = Math.min(window.devicePixelRatio || 1, 2);
  matte.width = Math.max(1, Math.round(box.width * sharp));
  matte.height = Math.max(1, Math.round(box.height * sharp));
  matte.getContext('2d')?.drawImage(svg, 0, 0, matte.width, matte.height);
  return {
    place,
    win: [(box.left - place.x) / s, (box.top - place.y) / s, (box.right - place.x) / s, (box.bottom - place.y) / s],
    matte,
    scrims,
    end,
    img,
  };
}

const dev = { rate: 1, hold: null as number | null };

interface Run {
  clock: { base: number; wall: number; rate: number; held: number | null };
  /** Restarts the clock from where it is, at `rate`, held at `held` if that is not null. */
  reclock: (rate: number, held: number | null) => void;
  t: number;
  phase: 'first half' | 'waiting' | 'second half' | 'landing';
  pushed: boolean;
  landed: boolean;
  /** How long the last frame took to draw, ms. */
  cost: number;
}
let current: Run | null = null;
/** Undoes whatever a run has changed so far, if it fails while it is being set up. */
let undo: (() => void) | null = null;

/** Ms to slide a partly hidden pile into the window before playing. */
const SLIDE_MS = 250;
/** Px: a smaller move than this is not worth a slide. */
const SLIDE_MIN_PX = 24;
/** Px: the pile's stage's top in the reference windows. */
const DESKTOP_PILE_TOP = 280;
const PHONE_PILE_TOP = 92;

/** The scroll that puts the pile's stage where the reference has it, when one is needed. */
function slideBy(kind: EntranceKind, pile: HTMLElement): number {
  const r = pile.getBoundingClientRect();
  const top = (pile.querySelector('.c-pile__stage') ?? pile).getBoundingClientRect().top;
  const { h } = viewport();
  if (kind === 'phone') return top - (PHONE_PILE_TOP * h) / REFERENCE.phone.h;
  const header = headerPx();
  if (r.top >= header && r.bottom <= h) return 0;
  return top - (header + ((DESKTOP_PILE_TOP - HEADER_PX) * (h - header)) / (REFERENCE.desktop.h - HEADER_PX));
}

/** `clickedAt`: the click's event time stamp. */
export function play(kind: EntranceKind, pile: PileAtClick, clickedAt: number): void {
  if (!artwork || !poses || !figureFiles || running) return;
  running = true;
  const by = slideBy(kind, pile.root);
  if (Math.abs(by) < SLIDE_MIN_PX) return begin(kind, pile, clickedAt);
  const from = window.scrollY;
  const started = performance.now();
  const step = () => {
    const p = Math.min(1, (performance.now() - started) / SLIDE_MS);
    jumpTo(from + by * smooth(p));
    requestAnimationFrame(p < 1 ? step : () => begin(kind, pile, clickedAt));
  };
  requestAnimationFrame(step);
}

function begin(kind: EntranceKind, pile: PileAtClick, clickedAt: number): void {
  if (!artwork || !poses || !figureFiles || !pile.root.isConnected) return stopped();
  try {
    run(kind, pile, artwork, poses.table, poses.sample, figureFiles, clickedAt);
  } catch (error) {
    if (import.meta.env.DEV) console.error(error);
    undo?.();
    document.querySelector('.c-entrance')?.remove();
    heroOnStage.value = false;
    stopped();
    void router.push(to('incursion', { aiId: 'invader' }));
  } finally {
    undo = null;
  }
}

function run(kind: EntranceKind, pile: PileAtClick, art: HTMLImageElement | HTMLCanvasElement, table: PoseTable, sample: ReturnType<typeof prepare>, files: Figures, clickedAt: number): void {
  const times = TIMES[kind];
  const f = times.f;
  const at = (ms: number) => ms * f * PLAYED;
  const second = at(SECOND_HALF);
  const total = at(TOTAL);
  const settle = SETTLE * PLAYED;

  const { w, h, d } = stageSize();

  const stage = document.createElement('div');
  stage.className = 'c-entrance';
  stage.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  canvas.className = 'c-entrance__canvas';
  const colours = palette();
  const strandScales = STRAND_SIZES.map((k) => d * k) as [number, number, number];
  const threadsGl = warmThreads?.live() ? warmThreads : null;
  threadsGl?.clear();
  const strands = threadsGl ? threadsGl.canvases : strandCanvases();
  stage.append(canvas, ...strands);
  const work = [document.createElement('canvas'), document.createElement('canvas')];
  const cells = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const mctx = work[0].getContext('2d');
  const qctx = work[1].getContext('2d');
  const cctx = cells.getContext('2d');
  if (!ctx || !mctx || !qctx || !cctx) throw new Error('no 2d canvas');
  const threadColours: [string, string, string] = [rgba(colours.threadGlow), rgba(colours.threadTip), rgba(colours.thread)];
  const strandCtx = threadsGl ? null : strands.map((c) => c.getContext('2d'));
  if (strandCtx?.some((c) => !c)) throw new Error('no 2d canvas');
  const glColours: [Rgb, Rgb, Rgb] = [colours.threadGlow, colours.threadTip, colours.thread];
  const paintThreads = (th: Threads, clock: number) => {
    if (threadsGl) threadsGl.draw(th, clock, strandScales, glColours);
    else drawThreads(th, clock, strandCtx as [CanvasRenderingContext2D, CanvasRenderingContext2D, CanvasRenderingContext2D], strandScales, threadColours);
  };
  let height = h;
  /** `k`: canvas px per device px. */
  /* A WebGL canvas loses its buffers whenever its size is set, even to the same size. */
  const size = (c: HTMLCanvasElement, k = 1) => {
    const cw = Math.round(w * d * k);
    const ch = Math.round(height * d * k);
    if (c.width !== cw) c.width = cw;
    if (c.height !== ch) c.height = ch;
    c.style.width = `${w}px`;
    c.style.height = `${height}px`;
  };
  const sizeAll = () => {
    for (const c of [canvas, ...work]) size(c);
    strands.forEach((c, i) => size(c, STRAND_SIZES[i]));
  };
  sizeAll();

  const pic = pile.painting.getBoundingClientRect();
  const start: Place = { s: pic.width / ART.w, x: pic.left, y: pic.top };
  const full = cover(kind, w, h);
  const ref = REFERENCE[kind];
  const layoutScale = kind === 'desktop' ? Math.min(w / ref.w, (h - headerPx()) / (ref.h - HEADER_PX)) : Math.min(w / ref.w, h / ref.h);
  const liveVeil = pile.root.querySelector<HTMLElement>('.c-pile__veil');
  const veilFrom = liveVeil ? parseFloat(getComputedStyle(liveVeil).opacity) : 0;
  document.body.append(stage);
  const copy = copyPile(pile.root, stage);
  undo = copy.restore;
  const wordsRect = table.monitors.words.rect;
  const pileStage = copy.stage.getBoundingClientRect();
  const pileRef: [number, number] = [wordsRect[0] - WORDS_AT[kind][0], wordsRect[1] - WORDS_AT[kind][1]];

  const spec = THREADS[kind];
  const grown = table.threads;
  const threadsStart: [number, number] = [pileStage.left + (grown.from[0] - pileRef[0]) * copy.unit, pileStage.top + (grown.from[1] - pileRef[1]) * copy.unit];
  const spread = Math.max(w / ref.w, h / ref.h);
  /* The screen's height, since a phone's toolbar can collapse mid-run. */
  const fieldH = Math.max(h, window.screen.height || 0);
  strands[0].style.filter = `blur(${THREAD_LOOK.glowRadius * spec.fine * spread}px)`;
  strands[1].style.filter = `blur(${THREAD_LOOK.tip[1] * spec.fine * spread}px)`;
  const threadsClock = (t: number) => (t / PLAYED - spec.delay) * THREADS_PACE;
  const fieldEnd = (spec.total / THREADS_PACE + spec.delay) * PLAYED;
  /* Laid out when the landing is measured, as the veins run from under the front one. */
  let veins: Threads | null = null;
  const veinsClock = (t: number) => (t / (PLAYED * f) - SECOND_HALF - spec.veinsAt) * VEINS_PACE;
  let grownField: { field: Threads; data: ImageData; cellsTo: (now: number) => boolean; lastCell: number } | null = null;
  const useField = ({ threads: field, order, last }: Field) => {
    cells.width = field.cols;
    cells.height = field.rows;
    const data = cctx.createImageData(field.cols, field.rows);
    const cellsTo = inTurn(
      field.cells,
      order,
      () => data.data.fill(0),
      (i) => (data.data[i * 4 + 3] = 255),
    );
    return (grownField = { field, data, cellsTo, lastCell: last });
  };
  const args = { w, h: fieldH, from: threadsStart, cell: spec.cell, scale: spread, vein: spec.vein, total: spec.total, fill: spec.fill };
  const growField = () => grownField ?? useField(computeField({ ...args, grown }));
  const fieldJob = ++fieldJobs;
  const onField = (event: MessageEvent<{ id: number; field: Field }>) => {
    if (event.data.id === fieldJob && !grownField && !ended) useField(event.data.field);
  };
  fieldWorker?.addEventListener('message', onField);
  fieldWorker?.postMessage({ id: fieldJob, kind, args });
  /** Whether the cells reach every canvas px. */
  const covers = () => Math.ceil(w / spec.cell) * spec.cell * d >= canvas.width && Math.ceil(fieldH / spec.cell) * spec.cell * d >= canvas.height;
  let covered = covers();
  const player = createPlayer(
    table,
    sample,
    copy,
    files,
    {
      faceRef: [ref.face.x * ref.w, ref.face.y * ref.h],
      face: [full.x + full.s * FACE.x, full.y + full.s * FACE.y],
      k: layoutScale,
      sp: full.s / ref.cover,
      pileRef,
      pile: [pileStage.left, pileStage.top],
      unit: copy.unit,
    },
    d,
    colours,
  );
  const eyeLight = (t: number, r: number) => 1.35 * smooth(seg(t, 0, at(110))) * (1 - smooth(seg(r, 0.3, 0.9)));

  const blockRandom = numbers(3);
  const blockCols = Math.ceil(ART.w / times.block);
  const blockWhen = Float32Array.from({ length: blockCols * Math.ceil(ART.h / times.block) }, () => blockRandom());
  /* The blocks gone, one px each, drawn unsmoothed at the blocks' size. */
  const blocks = document.createElement('canvas');
  blocks.width = blockCols;
  blocks.height = Math.ceil(ART.h / times.block);
  const bctx = blocks.getContext('2d');
  if (!bctx) throw new Error('no 2d canvas');
  const gone = bctx.createImageData(blocks.width, blocks.height);
  const crumbleTo = inTurn(
    blockWhen,
    timeOrder(blockWhen),
    () => gone.data.fill(0),
    (i) => (gone.data[i * 4 + 3] = 255),
  );
  const fillGone = (into: CanvasRenderingContext2D) => {
    into.imageSmoothingEnabled = false;
    into.drawImage(blocks, 0, 0, blocks.width * times.block, blocks.height * times.block);
    into.imageSmoothingEnabled = true;
  };
  let scrimFills: CanvasGradient[] | null = null;

  const clock = { base: 0, wall: performance.now(), rate: dev.rate, held: dev.hold };
  const now = () => clock.held ?? clock.base + (performance.now() - clock.wall) * clock.rate;
  const reclock = (rate: number, held: number | null) => {
    clock.base = now();
    clock.wall = performance.now();
    clock.rate = rate;
    clock.held = held;
  };
  const state: Run = { clock, reclock, t: 0, phase: 'first half', pushed: false, landed: false, cost: 0 };
  current = state;

  let raf = 0;
  let ours = false;
  let landing: Landing | null = null;
  let unlanded = false;
  /** Wall time the second half began waiting for the landing, if it had to. */
  let waitedFrom: number | null = null;
  let landingHeld = false;
  let ended = false;
  let skipped = false;
  const timers: number[] = [];

  /** @param lit His eyes' brightness, screened on a second time above 1. */
  const draw = (p: Place, lit: number) => {
    ctx.setTransform(p.s * d, 0, 0, p.s * d, p.x * d, p.y * d);
    ctx.drawImage(art, 0, 0, ART.w, ART.h);
    if (eyesLit && lit > 0) {
      ctx.globalCompositeOperation = 'screen';
      for (let left = lit; left > 0; left -= 1) {
        ctx.globalAlpha = Math.min(1, left);
        ctx.drawImage(eyesLit, 0, 0, ART.w, ART.h);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  };

  const firstHalf = (t: number) => {
    const g = inOut(seg(t, 0, at(GROWN)));
    const place = comeOn(between(start, full, g), COMING_ON * seg(t, at(GROWN), second) ** 1.3);
    const clock = threadsClock(t);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (clock >= 0 || !covered) {
      const { field, data, cellsTo, lastCell } = growField();
      if (cellsTo(clock)) cctx.putImageData(data, 0, 0);
      draw(place, eyeLight(t, 0));
      if (clock < lastCell || !covered) {
        ctx.globalCompositeOperation = 'destination-in';
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(cells, 0, 0, field.cols, field.rows, 0, 0, field.cols * field.cell * d, field.rows * field.cell * d);
        ctx.imageSmoothingEnabled = true;
        ctx.globalCompositeOperation = 'source-over';
      }
      paintThreads(field, clock);
    } else if (grownField) paintThreads(grownField.field, clock);
    if (copy.veil) copy.veil.style.opacity = String(veilFrom * (1 - smooth(seg(t, 0, at(400)))));
    player.draw(t, { ...place, lit: eyeLight(t, 0) });
  };

  const secondHalf = (t: number, land: Landing) => {
    const u = t - second;
    const pk = seg(u, at(times.back[0]), at(times.back[1]));
    const r = 1 - (1 - pk ** 1.4) ** 3;
    const sink = times.sink.px * layoutScale * Math.exp(-((((u / PLAYED / f) - times.sink.at) / SINK_SPREAD) ** 2));
    const place = comeOn(between(full, land.place, r), COMING_ON * (1 - r) ** 2);
    place.y += sink;
    player.draw(t, { ...place, lit: eyeLight(t, r) });
    paintThreads(veins ?? growField().field, veins ? veinsClock(t) : Infinity);
    const whole: Rect = [0, 0, ART.w, ART.h];
    const win = whole.map((v, i) => v + (land.win[i] - v) * r) as Rect;
    const crumble = smooth(seg(r, 0.3, 0.96));
    const dim = smooth(seg(r, 0.45, 1));
    const T = [place.s * d, 0, 0, place.s * d, place.x * d, place.y * d] as const;
    const [mw, mh] = [land.win[2] - land.win[0], land.win[3] - land.win[1]];

    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, work[0].width, work[0].height);
    mctx.setTransform(...T);
    if (crumble >= 1) {
      mctx.drawImage(land.matte, land.win[0], land.win[1], mw, mh);
    } else {
      mctx.fillStyle = '#fff';
      mctx.fillRect(win[0], win[1], win[2] - win[0], win[3] - win[1]);
      if (crumble > 0) {
        if (crumbleTo(crumble)) bctx.putImageData(gone, 0, 0);
        mctx.globalCompositeOperation = 'destination-out';
        fillGone(mctx);
        mctx.globalCompositeOperation = 'source-over';
        qctx.setTransform(1, 0, 0, 1, 0, 0);
        qctx.clearRect(0, 0, work[1].width, work[1].height);
        qctx.setTransform(...T);
        qctx.drawImage(land.matte, land.win[0], land.win[1], mw, mh);
        qctx.globalCompositeOperation = 'destination-in';
        fillGone(qctx);
        qctx.globalCompositeOperation = 'source-over';
        mctx.setTransform(1, 0, 0, 1, 0, 0);
        mctx.drawImage(work[1], 0, 0);
      }
    }
    mctx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    draw(place, eyeLight(t, r));
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(work[0], 0, 0);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (dim > 0) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = dim;
      scrimFills ??= land.scrims.map((scrim) => scrim.gradient(ctx));
      land.scrims.forEach((scrim, i) => {
        ctx.fillStyle = (scrimFills as CanvasGradient[])[i];
        ctx.fillRect(scrim.rect[0], 0, scrim.rect[2] - scrim.rect[0], height);
      });
      ctx.globalAlpha = 1;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  };

  /** Measured at the start of the next drawn frame, before it writes anything. */
  let landingDue = false;
  const navigate = () => {
    state.pushed = true;
    ours = true;
    router
      .push(to('incursion', { aiId: 'invader' }))
      .then(async (failure) => {
        ours = false;
        if (failure) return finish(false, true);
        await nextTick();
        if (ended) return;
        if (skipped) return finish(false, true);
        landingDue = true;
      })
      .catch((error) => {
        if (import.meta.env.DEV) console.error(error);
        finish(false, true);
      });
  };

  const measure = () => {
    landingDue = false;
    settledAt = window.scrollY;
    landing = measureLanding();
    if (landing) {
      player.land(landing.end);
      const m = player.endMap('first');
      veins = threadsFrom(table.veins.segs, (x, y) => apply(m, x, y), Math.hypot(m[0], m[2]), table.veins.total);
    } else unlanded = true;
    state.landed = Boolean(landing);
    if (waitedFrom !== null) {
      waitedFrom = null;
      reclock(dev.rate, dev.hold);
    }
  };

  const removeGuard = router.beforeEach(() => {
    if (!ours) finish(false, false);
  });

  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  /* Whether to leave the event to the browser, whose navigation ends the run. */
  const skip = (event: Event) => {
    const key = event instanceof KeyboardEvent ? event : null;
    const press = event instanceof MouseEvent ? event : null;
    const held = key ?? press ?? (typeof TouchEvent === 'function' && event instanceof TouchEvent ? event : null);
    if (held?.altKey || held?.ctrlKey || held?.metaKey || (press?.button ?? 0) > 2 || !event.cancelable) return;
    if (key && !SKIP_KEYS.has(key.key) && key.key.length !== 1) return;
    if (event.type === 'pointerdown' && !(event.target instanceof Node && stage.contains(event.target))) return;
    swallow(event);
    if (event.timeStamp - clickedAt < DEAF_MS || key?.repeat) return;
    /* Swallowed even after the run, so the press's click cannot land on the page. */
    if (event.type === 'pointerdown') {
      window.addEventListener('click', swallow, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 600);
    }
    if (skipped) return;
    skipped = true;
    if (!state.pushed) navigate();
    else if (!ours) finish(false, true);
  };
  /* Once the new page is in, only the reader's own scrolling ends a run. */
  let settledAt: number | null = null;
  const onScroll = () => {
    if (siteScrolling() || !state.pushed || ours || settledAt === null) return;
    if (Math.abs(window.scrollY - settledAt) > SCROLL_SLACK_PX) finish(false, true);
  };
  const onResize = () => {
    if (viewport().w !== w) return finish(true, false);
    const next = Math.max(height, viewport().h, window.innerHeight);
    if (next === height) return;
    height = next;
    sizeAll();
    covered = covers();
  };
  const onHidden = () => {
    if (document.hidden) finish(true, false);
  };
  const listeners: [EventTarget, string, EventListener, AddEventListenerOptions][] = [
    [window, 'keydown', skip, { capture: true }],
    [window, 'pointerdown', skip, { capture: true }],
    [window, 'wheel', skip, { capture: true, passive: false }],
    [window, 'touchmove', skip, { capture: true, passive: false }],
    [window, 'scroll', onScroll, { passive: true }],
    [window, 'resize', onResize, {}],
    [document, 'visibilitychange', onHidden, {}],
  ];
  for (const [target, name, fn, opts] of listeners) target.addEventListener(name, fn, opts);

  /* Where a run ends: `go` makes sure the navigation happens, `fade` fades the stage out. */
  function finish(go: boolean, fade: boolean): void {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(raf);
    for (const id of timers) window.clearTimeout(id);
    fieldWorker?.removeEventListener('message', onField);
    removeGuard();
    for (const [target, name, fn, opts] of listeners) target.removeEventListener(name, fn, opts);
    const done = () => {
      copy.restore();
      stage.remove();
      /* WebKit frees canvas memory late and caps it, so these are emptied now. */
      for (const c of [canvas, ...work, ...(threadsGl ? [] : strands), cells, blocks]) c.width = c.height = 0;
      threadsGl?.clear();
      player.dispose();
      heroOnStage.value = false;
      dev.hold = null;
      if (current === state) current = null;
      if (stopCurrent === stop) stopCurrent = null;
      stopped();
    };
    if (go && !state.pushed) navigate();
    if (!fade) return done();
    heroOnStage.value = false;
    stage.classList.add('c-entrance--leaving');
    stage.style.opacity = '0';
    window.setTimeout(done, fadeMs());
  }

  /* A wall-clock backstop that a held clock re-arms. */
  const watchdog = (wait: number) => {
    timers.push(
      window.setTimeout(() => {
        if (state.clock.held !== null) return watchdog(1000);
        if (now() < total) return watchdog((total - now()) / state.clock.rate + WATCHDOG_MS);
        finish(true, false);
      }, wait),
    );
  };

  /* One per run: a window can move to another screen. */
  const due = cadence();
  const frame = (at: number) => {
    raf = 0;
    if (ended) return;
    if (!due(at)) {
      raf = requestAnimationFrame(frame);
      return;
    }
    const started = performance.now();
    try {
      if (landingDue) measure();
      const t = now();
      state.t = t;
      if (!state.pushed && t >= fieldEnd) {
        navigate();
        raf = requestAnimationFrame(frame);
        return;
      }
      if (t < second) {
        state.phase = 'first half';
        firstHalf(t);
      } else if (!landing) {
        if (unlanded || (waitedFrom !== null && performance.now() - waitedFrom > LANDING_WAIT_MS)) return finish(true, true);
        if (waitedFrom === null) {
          waitedFrom = performance.now();
          reclock(state.clock.rate, second);
        }
        state.phase = 'waiting';
      } else if (t < total - settle) {
        state.phase = 'second half';
        secondHalf(t, landing);
      } else {
        const img = landing.img;
        if (img && !landingHeld) {
          landingHeld = true;
          reclock(state.clock.rate, total - settle);
          void Promise.race([img.decode().catch(() => undefined), new Promise((ok) => window.setTimeout(ok, DECODE_CAP_MS))]).then(() => reclock(dev.rate, dev.hold));
          /* Drawn from the held time on the next frame: this frame's `t` may already be past the end. */
          raf = requestAnimationFrame(frame);
          return;
        }
        state.phase = 'landing';
        heroOnStage.value = false;
        secondHalf(Math.min(t, total), landing);
        stage.style.opacity = String(1 - smooth(seg(t, total - settle, total)));
        if (t >= total) return finish(false, false);
      }
    } catch (error) {
      if (import.meta.env.DEV) console.error(error);
      return finish(true, false);
    }
    state.cost = performance.now() - started;
    raf = requestAnimationFrame(frame);
  };

  const stop = () => finish(true, false);
  stopCurrent = stop;
  heroOnStage.value = true;
  raf = requestAnimationFrame(frame);
  if (!ended) watchdog(total / state.clock.rate + WATCHDOG_MS);
}

let stopCurrent: (() => void) | null = null;
if (import.meta.hot) import.meta.hot.dispose(() => stopCurrent?.());

if (import.meta.env.DEV) {
  Object.assign(window, {
    __invaderEntrance: {
      rate(value: number) {
        dev.rate = Math.max(0.01, value);
        current?.reclock(dev.rate, current.clock.held);
      },
      hold(ms: number | null) {
        dev.hold = ms;
        current?.reclock(current.clock.rate, ms);
      },
      state: () => (current ? { t: current.t, phase: current.phase, pushed: current.pushed, landed: current.landed, cost: Math.round(current.cost) } : null),
      held: () => ({
        copies: [artwork, eyesLit, figureFiles?.art.alone, figureFiles?.art.heap].filter((image): image is HTMLCanvasElement => image instanceof HTMLCanvasElement && image.width > 0).map((image) => `${image.width}x${image.height}`),
        contexts: warmThreads?.live() ? 3 : 0,
        worker: Boolean(fieldWorker),
        warmed,
        waiting: releaseWanted,
      }),
    },
  });
}
