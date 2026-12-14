import { t as tr } from '@/content';
import { currentLocale } from '@/i18n/locales';
import { context2d, verticalGradient } from './canvas';
import type { PileCopy } from './clone';
import { inOut, seg, smooth } from './ease';
import { rgba, type Palette } from './palette';
import { createSignals, type GlassBox } from './signal';
import { ART, FIGURE } from './sizes';
import { apply, compose, decodeMap, invert, mixAffine, similarity, toBrowser, type Affine, type Pose, type PoseObject, type PoseTable, type Sample, type Sampled, type Shows } from './poses';
import { drawGlitched, glitchAt, SHADE, type FlightArt, type Glitch } from './tentacles';

/** `heap`: the figure with his heap's foot solid. */
export interface Figures {
  alone: HTMLImageElement;
  heap: HTMLImageElement;
  heapUrl: string;
  face: HTMLImageElement;
  art: { alone: CanvasImageSource; heap: CanvasImageSource };
  /** Null leaves out the tears and his monitor's shadow. */
  flight: FlightArt | null;
}

export interface Placement {
  /** His face in reference px. */
  faceRef: [number, number];
  /** His face in window px while he fills it. */
  face: [number, number];
  /** Layout px per reference px. */
  k: number;
  /** Painting scale against the reference window's. */
  sp: number;
  /** The pile's stage's top left at the click, in reference px. */
  pileRef: [number, number];
  /** The same, in window px. */
  pile: [number, number];
  /** Window px per stage unit. */
  unit: number;
}

export interface HeroEnd {
  /** Figure px to window px, for each of the three at rest in the hero. */
  figures: Record<'first' | 'face-high' | 'words', Affine>;
  /** The back two's fade down the figure, as the hero draws it. */
  backFade: string;
  /** Where the hero's ground fades its figures out: from, to (window px). */
  ground: [number, number];
}

/** Reference px from his face: where the near rule ends, and where the layout's takes over. */
const NEAR = [230, 380];
const WHO = ['first', 'face-high', 'words'] as const;
const BACK: readonly string[] = ['face-high', 'words'];
/** Figure px, unmirrored: where a carried monitor's top middle sits. */
const PIN = [510, 531];
/** A carried monitor's swing about its top middle: [degrees, radians per played ms]. */
const SWING = [1.5, 0.0033];
/** Its bob: [figure px, radians per played ms]. */
const BOB = [3.5, 0.0066];
/** The pile's watchers in the tables' order. */
const EYES = ['left', 'nook', 'foot'];
type Who = (typeof WHO)[number];

const css = (m: Affine) => `matrix(${m[0]},${m[2]},${m[1]},${m[3]},${m[4]},${m[5]})`;
const domToAffine = (m: DOMMatrix): Affine => [m.a, m.c, m.b, m.d, m.e, m.f];

/** An element's own px to window px, as it is laid out at rest. */
function restMatrix(el: HTMLElement): Affine {
  const parent = (el.offsetParent as HTMLElement | null) ?? document.body;
  const box = parent.getBoundingClientRect();
  const style = getComputedStyle(el);
  const [ox, oy] = style.transformOrigin.split(' ').map(parseFloat);
  /* CSS applies translate, rotate and scale before transform, all about the origin. */
  const own = new DOMMatrix();
  if (style.translate !== 'none') {
    const [tx = 0, ty = 0] = style.translate.split(' ').map(parseFloat);
    own.translateSelf(tx, ty);
  }
  if (style.rotate !== 'none') own.rotateSelf(parseFloat(style.rotate));
  if (style.scale !== 'none') {
    const [sx, sy = sx] = style.scale.split(' ').map(parseFloat);
    own.scaleSelf(sx, sy);
  }
  if (style.transform !== 'none') own.multiplySelf(new DOMMatrix(style.transform));
  const m = new DOMMatrix().translate(box.left + el.offsetLeft, box.top + el.offsetTop).translate(ox, oy).multiply(own).translate(-ox, -oy);
  return domToAffine(m);
}

interface Item {
  el: HTMLElement;
  /** Element px to the table's source px. */
  toSource: Affine;
  /** Window px to the element's parent px. */
  toParent: Affine;
  shown: boolean;
}

interface FigureLayer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
}

export function createPlayer(table: PoseTable, sample: Sample, copy: PileCopy, figures: Figures, placement: Placement, d: number, colours: Palette) {
  const objects = table.objects;
  /* Taken at the click: the warm-up may swap in new code art for the next run. */
  const flight = figures.flight;
  const stackBox = copy.stack.getBoundingClientRect();
  const toStack: Affine = [1, 0, 0, 1, -stackBox.left, -stackBox.top];
  const startMap = similarity(placement.unit, placement.pileRef, placement.pile);
  const ruleMap = similarity(placement.k, placement.faceRef, placement.face);
  const growEnd = table.growEnd;
  let hero: HeroEnd | null = null;
  const corrections = new Map<Who, Affine>();

  const items = new Map<number, Item>();
  const layers = new Map<number, FigureLayer>();
  const temp = document.createElement('canvas');
  const tctx = context2d(temp);


  const sourceOf = (at: Affine, rest: Affine) => compose(invert(rest), compose(invert(startMap), at));

  /**
   * Reads only.
   * @param at Where the element sat before anything moved.
   */
  function measure(el: HTMLElement, rest: Affine | undefined, at = restMatrix(el)) {
    const parent = (el.offsetParent as HTMLElement | null) ?? copy.stack;
    const pb = parent.getBoundingClientRect();
    return { toSource: rest ? sourceOf(at, rest) : ([1, 0, 0, 1, 0, 0] as Affine), toParent: [1, 0, 0, 1, -pb.left, -pb.top] as Affine };
  }

  /** Writes only. */
  function adopt(o: number, el: HTMLElement, at: { toSource: Affine; toParent: Affine }): Item {
    Object.assign(el.style, { left: '0px', top: '0px', right: 'auto', bottom: 'auto', translate: 'none', rotate: 'none', scale: 'none', transformOrigin: '0 0', margin: '0', willChange: 'transform, opacity' });
    const item = { el, ...at, shown: true };
    items.set(o, item);
    return item;
  }

  function spriteBox(o: number, sprite: { o: [number, number]; size: [number, number]; mask: string }, flip = false, fade = ''): Item {
    const box = document.createElement('div');
    box.className = 'c-entrance__sprite';
    Object.assign(box.style, { width: `${sprite.size[0]}px`, height: `${sprite.size[1]}px`, maskImage: `url(${sprite.mask})`, webkitMaskImage: `url(${sprite.mask})` });
    const art = document.createElement('div');
    art.className = 'c-entrance__art';
    Object.assign(art.style, {
      width: `${FIGURE.w}px`,
      height: `${FIGURE.h}px`,
      backgroundImage: `url(${figures.heapUrl})`,
      transform: `translate(${-sprite.o[0]}px, ${-sprite.o[1]}px)${flip ? ` translate(${FIGURE.w}px, 0) scaleX(-1)` : ''}`,
    });
    if (fade) Object.assign(art.style, { maskImage: fade, webkitMaskImage: fade });
    box.append(art);
    copy.stack.append(box);
    const item = { el: box, toSource: [1, 0, 0, 1, 0, 0] as Affine, toParent: toStack, shown: true };
    items.set(o, item);
    return item;
  }

  function figureLayer(o: number): FigureLayer {
    let layer = layers.get(o);
    if (!layer) {
      const canvas = document.createElement('canvas');
      canvas.className = 'c-entrance__figure';
      copy.stack.append(canvas);
      layer = { canvas, ctx: context2d(canvas), w: 0, h: 0 };
      layers.set(o, layer);
    }
    return layer;
  }

  const monitorFor = (ob: PoseObject) => copy.monitors.get(ob.role.startsWith('seat') ? 'deconstructor' : ob.id);
  /* Measured before any is moved: a seat is a clone of a monitor that may already have been. */
  const monitorsAt = new Map([...copy.monitors.values()].map((mon) => [mon.el, restMatrix(mon.el)] as const));
  const spots = copy.watchers.filter((w) => getComputedStyle(w).display !== 'none').map((w) => ({ w, at: restMatrix(w) }));
  const driven = new Set<HTMLElement>();

  /* The copies go in first, then everything is read, then written. */
  const toAdopt: { o: number; el: HTMLElement; rest: Affine | undefined; at?: Affine }[] = [];
  objects.forEach((ob, o) => {
    if (ob.k === 'mon') {
      const mon = monitorFor(ob);
      if (!mon) return;
      let el = mon.el;
      if (ob.role.startsWith('seat')) {
        el = mon.el.cloneNode(true) as HTMLElement;
        mon.el.after(el);
      }
      toAdopt.push({ o, el, rest: ob.rest, at: monitorsAt.get(mon.el) });
    } else if (ob.k === 'watcher') {
      const [eye, n] = ob.id.split('.').map(Number);
      const firstOfEye = objects.find((x) => x.k === 'watcher' && x.id === `${eye}.0`);
      const named = spots.find((s) => s.w.classList.contains(`c-pile__watcher--${EYES[eye]}`));
      const home = (firstOfEye ?? ob).rest ?? [1, 0, 0, 1, 0, 0];
      const [ex, ey] = apply(startMap, home[4], home[5]);
      const far = (at: Affine) => Math.hypot(at[4] - ex, at[5] - ey);
      const spot = named ?? spots.reduce<(typeof spots)[number] | null>((best, s) => (!best || far(s.at) < far(best.at) ? s : best), null);
      if (!spot) return;
      const el = n === 0 ? spot.w : (spot.w.cloneNode(true) as HTMLElement);
      if (n !== 0) spot.w.after(el);
      driven.add(spot.w);
      toAdopt.push({ o, el, rest: firstOfEye?.rest ?? ob.rest, at: spot.at });
    } else if (ob.k === 'mist' && copy.mist) {
      toAdopt.push({ o, el: copy.mist, rest: ob.rest });
    }
  });
  const measured = toAdopt.map((a) => measure(a.el, a.rest, a.at));
  const seatSizes = new Map(toAdopt.filter((a) => objects[a.o].role.startsWith('seat')).map((a) => [a.o, [a.el.offsetWidth, a.el.offsetHeight]] as const));

  const glasses = new Map(
    [...copy.root.querySelectorAll<HTMLElement>('.c-pile__glass')].map((g) => {
      const gs = getComputedStyle(g);
      return [
        g,
        {
          left: g.offsetLeft,
          top: g.offsetTop,
          w: g.clientWidth,
          h: g.clientHeight,
          static: gs.position === 'static',
          layout: { padding: gs.padding, display: gs.display, flexDirection: gs.flexDirection, justifyContent: gs.justifyContent, alignItems: gs.alignItems, gap: gs.gap, background: gs.background },
        },
      ] as const;
    }),
  );
  toAdopt.forEach((a, i) => adopt(a.o, a.el, measured[i]));

  const liftAt = new Map([...sample.flights.liftAt].filter(([who]) => BACK.includes(who)));
  const pins = new Map<
    number,
    {
      /** The monitor's top middle, source px. */
      top: [number, number];
      /** Figure px per source px. */
      s: number;
      /** Element px. */
      size: readonly [number, number];
    }
  >();
  const seatOf = new Map<string, number>();
  objects.forEach((ob, o) => {
    const item = items.get(o);
    const size = seatSizes.get(o);
    const s = sample.flights.seatScale.get(o);
    if (!ob.role.startsWith('seat') || !BACK.includes(ob.who) || !item || !size || s === undefined) return;
    pins.set(o, { top: apply(item.toSource, size[0] / 2, 0), s, size });
    seatOf.set(ob.who, o);
  });
  /** Filled before anything is drawn: his canvas, drawn before his monitor, casts its shadow. */
  const carriedNow = new Map<number, { m: Affine; on: number; alpha: number }>();
  objects.forEach((ob, o) => {
    if (ob.k === 'twin') {
      const sprite = table.twins[ob.id];
      if (sprite) spriteBox(o, sprite);
    } else if (ob.k === 'piece') {
      const piece = table.strip?.pieces[Number(ob.id)];
      if (piece) spriteBox(o, piece);
    }
  });

  copy.watchers.forEach((w, i) => {
    if (driven.has(w)) return;
    w.remove();
    copy.keep(copy.liveWatchers[i]);
  });

  for (const mon of copy.monitors.values()) if (![...items.values()].some((i) => i.el === mon.el)) mon.el.style.visibility = 'hidden';

  const glassOf = (g: HTMLElement): GlassBox => glasses.get(g) ?? { left: 0, top: 0, w: 1, h: 1, static: false, layout: {} };
  const signals = createSignals(d, placement.unit, colours, figures.face, glassOf);

  for (const sprite of [...Object.values(table.twins), ...(table.strip?.pieces ?? []), ...Object.values(table.built ?? {}).flatMap((b) => Object.values(b.sockets))]) {
    const img = new Image();
    img.src = sprite.mask;
    void img.decode().catch(() => undefined);
  }


  const words = copy.monitors.get('words')?.glass ?? null;
  const prompter = copy.monitors.get('prompter')?.glass ?? null;
  const LINE = tr('incursion.entrance.here');
  const CELLS = table.W > 600 ? 20 : 14;
  const ORDER = table.W > 600 ? [1, 3, 8, 0, 2, 9, 6, 12, 11, 5, 4, 7, 16, 10, 18, 13, 14, 17, 15, 19] : [2, 0, 3, 5, 6, 1, 4, 10, 7, 12, 8, 11, 9, 13];
  let program: { box: HTMLElement; lines: HTMLElement[]; bar: HTMLElement; cells: HTMLElement[]; typed: HTMLElement } | null = null;
  let programKey = '';
  function showProgram(out: number, typ: number) {
    if (!words) return;
    if (!program) {
      words.classList.add('c-pile__glass--program');
      const box = document.createElement('div');
      box.className = 'c-entrance__program';
      const lines = [tr('incursion.entrance.breach'), tr('incursion.entrance.containment')].map((text) => {
        const p = document.createElement('p');
        p.textContent = text;
        box.append(p);
        return p;
      });
      const bar = document.createElement('p');
      bar.append(`${tr('incursion.entrance.infection')} [`);
      const cells = Array.from({ length: CELLS }, () => {
        const i = document.createElement('i');
        bar.append(i);
        return i;
      });
      bar.append(']');
      box.append(bar);
      const prompt = words.querySelector<HTMLElement>('.c-pile__prompt');
      const typed = document.createElement('span');
      if (prompt) {
        prompt.querySelectorAll('span').forEach((s) => (s.style.display = 'none'));
        prompt.append(typed);
        prompt.before(box);
      } else words.append(box);
      program = { box, lines, bar, cells, typed };
    }
    const key = `${out}:${typ}`;
    if (key === programKey) return;
    programKey = key;
    const n = Math.round(out);
    program.lines.forEach((p, i) => (p.style.visibility = n > i ? '' : 'hidden'));
    program.bar.style.visibility = n >= 3 ? '' : 'hidden';
    const filled = new Set(ORDER.slice(0, Math.max(0, n - 3)));
    program.cells.forEach((c, i) => {
      c.textContent = filled.has(i) ? '#' : '-';
      c.classList.toggle('is-off', !filled.has(i));
    });
    program.typed.textContent = LINE.slice(0, Math.round(typ));
  }

  let countKey = -1;
  const lore = prompter?.querySelector<HTMLElement>('.c-pile__lore') ?? null;
  function showCount(i: number) {
    if (!lore || Math.round(i) === countKey) return;
    countKey = Math.round(i);
    const p = countKey / 23;
    const fmt = (n: number) => Math.floor(n).toLocaleString(currentLocale.value);
    lore.classList.add('c-entrance__counts');
    lore.textContent = `${tr('incursion.entrance.nodes', { count: fmt(2 ** (8 * p)) })}\n${tr('incursion.entrance.invaded', { count: fmt(2 ** (14 * p)) })}`;
  }


  const screens = new Map<HTMLElement, { dark: HTMLElement; face: HTMLImageElement; view: HTMLImageElement; pic: HTMLElement[] }>();
  function screenOf(el: HTMLElement) {
    let s = screens.get(el);
    if (s) return s;
    const glass = el.querySelector<HTMLElement>('.c-pile__glass') as HTMLElement;
    const pic = [...glass.children] as HTMLElement[];
    const dark = document.createElement('i');
    dark.className = 'c-entrance__dark';
    const face = new Image();
    face.className = 'c-entrance__face';
    face.src = figures.face.src;
    face.alt = '';
    const view = new Image();
    view.className = 'c-entrance__view';
    view.src = figures.alone.src;
    view.alt = '';
    glass.append(dark, face, view);
    s = { dark, face, view, pic };
    screens.set(el, s);
    return s;
  }

  function drawScreen(item: Item, p: Shows) {
    const s = screenOf(item.el);
    const empty = p.em ?? (p.gl !== undefined ? 1 : 0);
    const glassKind = p.gl ?? 0;
    const fw = p.fw ?? 0;
    for (const el of s.pic) el.style.opacity = String(1 - empty);
    const faceOn = glassKind === 2 ? 1 : glassKind === 1 ? 1 : fw;
    s.dark.style.opacity = String(empty);
    s.face.style.opacity = String(empty * Math.max(faceOn, fw));
    const vw = p.vw;
    if (vw && vw[6] > 0) {
      const Ta: Affine = [vw[0], vw[1], vw[2], vw[3], vw[4], vw[5]];
      const glass = s.view.parentElement as HTMLElement;
      const box = glassOf(glass);
      const toGlass: Affine = [1, 0, 0, 1, -box.left, -box.top];
      /* Ta is the table's monitor px to figure px, mirrored on a face monitor. */
      const mirror: Affine = vw[7] === 'bodyf' ? [-1, 0, 0, 1, FIGURE.w, 0] : [1, 0, 0, 1, 0, 0];
      const m = compose(toGlass, compose(invert(item.toSource), compose(toBrowser(invert(Ta)), mirror)));
      s.view.style.transform = css(m);
      s.view.style.opacity = String(vw[6]);
    } else s.view.style.opacity = '0';
  }


  let painting: { s: number; x: number; y: number; lit: number } | null = null;
  /** Live lists: a signal's trace adds copies later, and those move too. */
  const windows = new Map<HTMLElement, { box: GlassBox; pic: HTMLCollectionOf<HTMLElement>; lit: HTMLCollectionOf<HTMLElement>; look: HTMLCollectionOf<HTMLElement> } | null>();
  const laidOut = new WeakSet<HTMLElement>();
  function windowOf(el: HTMLElement) {
    if (windows.has(el)) return windows.get(el) ?? null;
    const glass = el.querySelector<HTMLElement>('.c-pile__glass');
    const w = glass
      ? {
          box: glassOf(glass),
          pic: glass.getElementsByClassName('c-pile__pic') as HTMLCollectionOf<HTMLElement>,
          lit: glass.getElementsByClassName('c-pile__lit') as HTMLCollectionOf<HTMLElement>,
          look: glass.getElementsByClassName('c-pile__look') as HTMLCollectionOf<HTMLElement>,
        }
      : null;
    windows.set(el, w);
    return w;
  }
  function drawWindow(item: Item, screen: Affine) {
    if (!painting) return;
    const w = windowOf(item.el);
    if (!w) return;
    const toGlass = compose([1, 0, 0, 1, -w.box.left, -w.box.top], invert(compose(screen, item.toSource)));
    const place: Affine = [painting.s, 0, 0, painting.s, painting.x, painting.y];
    const lay = (img: HTMLElement, scale: number) => {
      if (!laidOut.has(img)) {
        Object.assign(img.style, { left: '0', top: '0', width: `${ART.w / scale}px`, transformOrigin: '0 0', transition: 'none' });
        laidOut.add(img);
      }
      img.style.transform = css(compose(toGlass, compose(place, [scale, 0, 0, scale, 0, 0])));
    };
    for (const img of w.pic) lay(img, 1);
    for (const img of w.lit) {
      lay(img, 2);
      img.style.opacity = String(Math.min(1, painting.lit));
      img.style.filter = `brightness(${Math.max(1, painting.lit)})`;
    }
    for (const img of w.look) {
      lay(img, 2);
      img.style.opacity = '0';
    }
  }


  /** A quarter-size time map as an alpha mask, refilled when its inputs change. */
  interface TimeMask {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D;
    data: ImageData;
    key: string;
  }
  /* Every map in a table is the same size. */
  const { w: MAP_W, h: MAP_H } = Object.values(table.maps)[0] ?? { w: 240, h: 294 };
  /** A time-map px with no time. */
  const NEVER = 65535;
  const decoded = new Map<string, Uint16Array>();
  const timeMap = (name: string) => {
    let v = decoded.get(name);
    if (!v) decoded.set(name, (v = decodeMap(table.maps[name])));
    return v;
  };
  const timeMasks = new Map<string, TimeMask>();
  const decodeAll = () => Object.keys(table.maps).forEach(timeMap);
  if (typeof requestIdleCallback === 'function') requestIdleCallback(decodeAll, { timeout: 1500 });
  else setTimeout(decodeAll, 500);
  function timeMask(slot: string, key: string, fill: (alpha: Uint8ClampedArray) => void): HTMLCanvasElement {
    let m = timeMasks.get(slot);
    if (!m) {
      const canvas = document.createElement('canvas');
      canvas.width = MAP_W;
      canvas.height = MAP_H;
      const ctx = context2d(canvas);
      m = { canvas, ctx, data: ctx.createImageData(MAP_W, MAP_H), key: '' };
      timeMasks.set(slot, m);
    }
    if (m.key !== key) {
      m.key = key;
      fill(m.data.data);
      m.ctx.putImageData(m.data, 0, 0);
    }
    return m.canvas;
  }
  /** Shown where the time has come (`trev`), or until it has (`tl`, shifted by `sh`). */
  function revealMask(name: 'trev' | 'tl', limit: number, sh: number) {
    return timeMask(name, `${limit}:${sh}`, (alpha) => {
      const v = timeMap(name);
      for (let i = 0; i < v.length; i++) {
        const t = v[i];
        alpha[i * 4 + 3] = t === NEVER ? (name === 'tl' ? 255 : 0) : name === 'trev' ? (t <= limit ? 255 : 0) : t + sh > limit ? 255 : 0;
      }
    });
  }
  /** One of the back two's heap: rows above `top` at `x`, the rest as its pieces arrive. */
  function backHeapMask(key: string, t2: number, x: number) {
    const top = (table.built?.[key]?.top_rows ?? 540) / 4;
    return timeMask(`back:${key}`, `${t2}:${x}`, (alpha) => {
      const bin = timeMap(`tbin:${key}`);
      const soft = timeMap(`tsoft:${key}`);
      for (let i = 0; i < bin.length; i++) {
        let a: number;
        if (i / MAP_W < top) a = x;
        else {
          const hard = bin[i] !== NEVER && bin[i] <= t2 ? 1 : 0;
          const s = soft[i] === NEVER ? 0 : Math.min(1, Math.max(0, (t2 - soft[i]) / 150 + 1));
          a = Math.max(hard, s);
        }
        alpha[i * 4 + 3] = 255 * a;
      }
    });
  }

  let backFade: ((ctx: CanvasRenderingContext2D) => CanvasGradient) | null = null;
  let backFill: CanvasGradient | null = null;

  temp.width = FIGURE.w;
  temp.height = FIGURE.h;
  const heapCanvas = document.createElement('canvas');
  heapCanvas.width = FIGURE.w;
  heapCanvas.height = FIGURE.h;
  const hctx = context2d(heapCanvas);

  const mirrored = (ob: PoseObject) => ob.id === 'bodyf' || (ob.id.startsWith('back:') && Boolean(table.built?.[ob.id.slice(5)]?.flip));

  /** Null for any figure but the back two after lift-off. */
  function glitchOf(ob: PoseObject, p: Shows, t: number): Glitch | null {
    const lifted = liftAt.get(ob.who);
    if (lifted === undefined || !BACK.includes(ob.who) || t < lifted) return null;
    const rv = p.rv ?? [0, 1];
    /* His heap comes in pieces from t2 100 on: the glitch calms as it does. */
    const g = ob.id.startsWith('back:') ? glitchAt(t, lifted, 1, 1 - seg(rv[0] === 4 ? rv[1] : 0, 100, 800)) : glitchAt(t, lifted, smooth(p.lf ?? 0), 1);
    return g.tears > 0 ? g : null;
  }

  const glitched = new Map<string, { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; key: string }>();
  function glitchedArt(who: string, g: Glitch, mirrored: boolean) {
    let art = glitched.get(who);
    if (!art) {
      const canvas = document.createElement('canvas');
      canvas.width = FIGURE.w;
      canvas.height = FIGURE.h;
      art = { canvas, ctx: context2d(canvas), key: '' };
      glitched.set(who, art);
    }
    const key = `${g.key}:${mirrored}`;
    if (art.key !== key) {
      drawGlitched(art.ctx, figures.art.alone, g, flight, colours, mirrored);
      art.key = key;
    }
    return art.canvas;
  }

  function drawFigure(o: number, ob: PoseObject, pose: Pose, screen: Affine, t: number, front: boolean) {
    const layer = figureLayer(o);
    const corners = [apply(screen, 0, 0), apply(screen, FIGURE.w, 0), apply(screen, 0, FIGURE.h), apply(screen, FIGURE.w, FIGURE.h)];
    const pad = 4;
    const x0 = Math.floor(Math.min(...corners.map((c) => c[0])) - pad);
    const y0 = Math.floor(Math.min(...corners.map((c) => c[1])) - pad);
    const x1 = Math.ceil(Math.max(...corners.map((c) => c[0])) + pad);
    const y1 = Math.ceil(Math.max(...corners.map((c) => c[1])) + pad);
    const bw = Math.min(4096, Math.round((x1 - x0) * d));
    const bh = Math.min(4096, Math.round((y1 - y0) * d));
    if (bw > layer.w || bh > layer.h) {
      layer.w = Math.min(4096, Math.max(layer.w, Math.ceil((bw * 1.3) / 64) * 64));
      layer.h = Math.min(4096, Math.max(layer.h, Math.ceil((bh * 1.3) / 64) * 64));
      layer.canvas.width = layer.w;
      layer.canvas.height = layer.h;
      layer.canvas.style.width = `${layer.w / d}px`;
      layer.canvas.style.height = `${layer.h / d}px`;
    }
    const ctx = layer.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, layer.w, layer.h);
    const local = compose([d, 0, 0, d, -x0 * d, -y0 * d], screen);
    layer.canvas.style.transform = css(compose(toStack, [1, 0, 0, 1, x0, y0]));

    const p = pose.p;
    const rv = p.rv ?? [0, 1];
    const flip = mirrored(ob);
    const source = ob.id === 'art' || ob.id.startsWith('back:') ? figures.art.heap : figures.art.alone;
    const glitch = glitchOf(ob, p, t);
    const drawSource = (into: CanvasRenderingContext2D, img: CanvasImageSource, alpha = 1) => {
      if (alpha <= 0) return;
      into.save();
      into.globalAlpha = alpha;
      if (glitch && img === figures.art.alone) {
        into.drawImage(glitchedArt(ob.who, glitch, Boolean(flip)), 0, 0);
      } else {
        if (flip) {
          into.translate(FIGURE.w, 0);
          into.scale(-1, 1);
        }
        into.drawImage(img, 0, 0, FIGURE.w, FIGURE.h);
      }
      into.restore();
    };

    ctx.setTransform(...toBrowser(local));
    if (rv[0] === 0 && (glitch || !flip)) {
      /* A mirror is exact only on a 1:1 copy: the scratch canvas, or a glitched figure's own. */
      ctx.globalAlpha = Math.min(1, rv[1]) * pose.alpha;
      if (glitch) ctx.drawImage(glitchedArt(ob.who, glitch, Boolean(flip)), 0, 0);
      else ctx.drawImage(source, 0, 0, FIGURE.w, FIGURE.h);
      ctx.globalAlpha = 1;
    } else {
      tctx.globalCompositeOperation = 'source-over';
      tctx.clearRect(0, 0, FIGURE.w, FIGURE.h);
      if (rv[0] === 4) {
        const [, t2, x] = rv;
        hctx.globalCompositeOperation = 'source-over';
        hctx.clearRect(0, 0, FIGURE.w, FIGURE.h);
        drawSource(hctx, figures.art.heap);
        hctx.globalCompositeOperation = 'destination-in';
        if (hero) {
          /* A fade that cannot be read is a gradient with no stops, which hides the heap. */
          backFill ??= backFade ? backFade(hctx) : hctx.createLinearGradient(0, 0, 0, FIGURE.h);
          hctx.fillStyle = backFill;
          hctx.fillRect(0, 0, FIGURE.w, FIGURE.h);
        }
        hctx.imageSmoothingEnabled = false;
        hctx.drawImage(backHeapMask(ob.id.slice(5), t2, x), 0, 0, FIGURE.w, FIGURE.h);
        hctx.imageSmoothingEnabled = true;
        drawSource(tctx, figures.art.alone, 1 - x);
        tctx.drawImage(heapCanvas, 0, 0);
      } else {
        drawSource(tctx, source);
        if (rv[0] !== 0) {
          tctx.globalCompositeOperation = 'destination-in';
          if (rv[0] === 1) {
            const [, ya, soft] = rv;
            const g = tctx.createLinearGradient(0, ya, 0, ya + soft);
            g.addColorStop(0, '#000');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            tctx.fillStyle = g;
            tctx.fillRect(0, 0, FIGURE.w, FIGURE.h);
          } else {
            tctx.imageSmoothingEnabled = false;
            tctx.drawImage(revealMask(rv[0] === 2 ? 'trev' : 'tl', rv[1], rv[2] ?? 0), 0, 0, FIGURE.w, FIGURE.h);
            tctx.imageSmoothingEnabled = true;
          }
          tctx.globalCompositeOperation = 'source-over';
        }
      }
      ctx.globalAlpha = rv[0] === 0 ? Math.min(1, rv[1]) * pose.alpha : pose.alpha;
      ctx.drawImage(temp, 0, 0);
      ctx.globalAlpha = 1;
    }
    if (front) shadeUnder(ctx, local, pose, ob.who);
    const lift = p.lf ?? 0;
    const scale = Math.hypot(screen[0], screen[2]) / 0.42;
    layer.canvas.style.filter = lift > 0.01 ? `drop-shadow(0 ${(12 * lift * 0.42 + 2) * scale}px ${(11 * 0.42 + 2) * 2 * scale}px ${rgba(colours.shadow, 0.5 * lift)})` : '';
    const foot = p.ft ?? 0;
    if (foot > 0 && hero) {
      ctx.setTransform(d, 0, 0, d, -x0 * d, -y0 * d);
      const [g0, g1] = hero.ground;
      const g = ctx.createLinearGradient(0, g0, 0, g1);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${foot})`);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = g;
      ctx.fillRect(x0, g0, x1 - x0, y1 - g0);
      ctx.globalCompositeOperation = 'source-over';
    }
  }


  function lastFigure(draws: Sampled['draws'], who: string) {
    for (let i = draws.length - 1; i >= 0; i--) {
      const r = draws[i];
      if (r.m && objects[r.o].k === 'fig' && objects[r.o].who === who) return r;
    }
    return undefined;
  }

  function mapFor(t: number, who: string, sampled: Sampled): Affine {
    const g = inOut(seg(t, 0, growEnd));
    let map = mixAffine(startMap, ruleMap, g);
    if (who && WHO.includes(who as Who)) {
      const figure = lastFigure(sampled.draws, who);
      if (figure?.m) {
        const [ax, ay] = apply(figure.m, table.ANCHOR[0], table.ANCHOR[1]);
        const dx = ax - placement.faceRef[0];
        const dy = ay - placement.faceRef[1];
        const dist = Math.hypot(dx, dy);
        const near = (placement.sp + placement.k) / 2;
        const s = dist <= NEAR[0] ? near : dist >= NEAR[1] ? placement.k : near + (placement.k - near) * smooth(seg(dist, NEAR[0], NEAR[1]));
        map = [map[0], map[1], map[2], map[3], map[4] + (s - placement.k) * dx * g, map[5] + (s - placement.k) * dy * g];
      }
      const fix = corrections.get(who as Who);
      if (fix && table.march) map = mixAffine(map, compose(fix, map), smooth(seg(t, table.march[0], table.march[1])));
    }
    return map;
  }

  function land(end: HeroEnd) {
    hero = end;
    backFade = verticalGradient(end.backFade, [0, 0, FIGURE.w, FIGURE.h]);
    if (!backFade && end.backFade !== 'none' && import.meta.env.DEV) console.warn("entrance: the back figures' fade could not be read", end.backFade);
    backFill = null;
    /* Made once the hero's fade is known: the sockets are cut from the heaps it fades. */
    objects.forEach((ob, o) => {
      if (ob.k !== 'socket' || items.has(o)) return;
      const [key, place] = ob.id.split(':');
      const built = table.built?.[key];
      const sprite = built?.sockets[place];
      if (!sprite) return;
      const item = spriteBox(o, sprite, built.flip, end.backFade);
      item.el.style.visibility = 'hidden';
      item.shown = false;
    });
    const last = sample(table.total - 1);
    for (const who of WHO) {
      const fig = lastFigure(last.draws, who);
      if (!fig?.m) continue;
      const map = mixAffine(startMap, ruleMap, 1);
      corrections.set(who, compose(end.figures[who], invert(compose(map, fig.m))));
    }
  }

  function pinned(pose: Pose, ob: PoseObject, sampled: Sampled, t: number): Affine | null {
    const pin = pins.get(pose.o);
    if (!pin || !pose.m) return null;
    const fig = lastFigure(sampled.draws, ob.who);
    if (!fig?.m) return null;
    const figOb = objects[fig.o];
    const on = figOb.id.startsWith('back:') ? 1 : smooth(fig.p.lf ?? 0);
    if (on <= 0) return null;
    const a = (Math.sin(t * SWING[1]) * SWING[0] * Math.PI) / 180;
    const [c, sn, k] = [Math.cos(a), Math.sin(a), pin.s];
    const x = mirrored(figOb) ? FIGURE.w - PIN[0] : PIN[0];
    const y = PIN[1] + Math.sin(t * BOB[1]) * BOB[0];
    const toFigure = compose([c * k, -sn * k, sn * k, c * k, x, y], [1, 0, 0, 1, -pin.top[0], -pin.top[1]]);
    const m = mixAffine(pose.m, compose(fig.m, toFigure), on);
    carriedNow.set(pose.o, { m, on, alpha: pose.alpha });
    return m;
  }

  /** 15 px down and 20 px soft, in the monitor's px. */
  function shadeUnder(ctx: CanvasRenderingContext2D, local: Affine, pose: Pose, who: string) {
    const seat = seatOf.get(who);
    const now = seat === undefined ? undefined : carriedNow.get(seat);
    const item = seat === undefined ? undefined : items.get(seat);
    const pin = seat === undefined ? undefined : pins.get(seat);
    if (!now || !item || !pin || !pose.m || !flight) return;
    ctx.setTransform(...toBrowser(compose(local, compose(invert(pose.m), compose(now.m, item.toSource)))));
    ctx.globalAlpha = 0.55 * now.on * now.alpha;
    const ax = pin.size[0] / (SHADE.w - 2 * SHADE.margin);
    const ay = pin.size[1] / (SHADE.h - 2 * SHADE.margin);
    ctx.drawImage(flight.shade, -SHADE.margin * ax, 15 - SHADE.margin * ay, SHADE.w * ax, SHADE.h * ay);
    ctx.globalAlpha = 1;
  }

  function draw(t: number, paint: { s: number; x: number; y: number; lit: number }) {
    painting = paint;
    const sampled = sample(t);
    const seen = new Set<number>();
    const maps = new Map<string, Affine>();
    const mapOf = (who: string) => {
      let m = maps.get(who);
      if (!m) maps.set(who, (m = mapFor(t, who, sampled)));
      return m;
    };
    carriedNow.clear();
    const carried = new Map<number, Affine>();
    for (const pose of sampled.draws) {
      const m = pins.has(pose.o) ? pinned(pose, objects[pose.o], sampled, t) : null;
      if (m) carried.set(pose.o, m);
    }
    sampled.draws.forEach((pose, z) => {
      const ob = objects[pose.o];
      seen.add(pose.o);
      if (!pose.m) return;
      const screen = compose(mapOf(ob.who), carried.get(pose.o) ?? pose.m);
      if (ob.k === 'fig') {
        drawFigure(pose.o, ob, pose, screen, t, lastFigure(sampled.draws, ob.who) === pose);
        const layer = layers.get(pose.o) as FigureLayer;
        layer.canvas.style.zIndex = String(100 + z);
        layer.canvas.style.visibility = '';
        return;
      }
      const item = items.get(pose.o);
      if (!item) return;
      const m = compose(item.toParent, compose(screen, item.toSource));
      item.el.style.transform = css(toBrowser(m));
      item.el.style.opacity = String(pose.alpha);
      item.el.style.zIndex = String(100 + z);
      if (!item.shown) {
        item.el.style.visibility = '';
        item.shown = true;
      }
      const p = pose.p;
      if (ob.k === 'mon') {
        if (p.pg) showProgram(p.pg[0], p.pg[1]);
        if (p.cn !== undefined) showCount(p.cn);
        if (ob.id === 'deconstructor') drawScreen(item, p);
        if (p.wd) drawWindow(item, screen);
        if (p.sg) signals.draw(item.el, p.sg);
      } else if (ob.k === 'watcher' && p.lt !== undefined) {
        const lt = p.lt;
        item.el.style.filter = `brightness(${0.62 + 0.58 * lt}) saturate(${0.9 + 0.25 * lt})`;
      }
    });
    for (const [o, item] of items) {
      if (!seen.has(o) && item.shown) {
        item.el.style.visibility = 'hidden';
        item.shown = false;
      }
    }
    for (const [o, layer] of layers) if (!seen.has(o)) layer.canvas.style.visibility = 'hidden';
  }

  /** The reference window's px to these, about one of the three, once all have landed. */
  const endMap = (who: Who) => mapFor(table.total - 1, who, sample(table.total - 1));

  const dispose = () => {
    signals.dispose();
    const all = [...[...layers.values()].map((l) => l.canvas), ...[...timeMasks.values()].map((m) => m.canvas), ...[...glitched.values()].map((g) => g.canvas), temp, heapCanvas];
    for (const c of all) c.width = c.height = 0;
  };

  return { draw, land, endMap, dispose };
}
