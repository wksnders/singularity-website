import { context2d } from './canvas';
import { seg, smooth } from './ease';
import { rgba, type Palette } from './palette';
import { numbers } from './threads';

/** Read once, before anything moves. */
export interface GlassBox {
  left: number;
  top: number;
  w: number;
  h: number;
  /** Its `position` is static. */
  static: boolean;
  layout: Partial<CSSStyleDeclaration>;
}

/**
 * @param d Canvas px per window px.
 * @param unit Window px per stage unit.
 */
export function createSignals(d: number, unit: number, colours: Palette, face: HTMLImageElement, glassOf: (glass: HTMLElement) => GlassBox) {
  const dark = rgba(colours.glass);
  const tint = colours.violet.map((v, i) => v * 0.7 + colours.pink[i] * 0.3) as Palette['violet'];

  /** Per `sg` mode. */
  const SIGNAL: {
    /** Ms after the switch-off over which the picture rolls away. */
    off: number[];
    /** Ms over which his face opens between the lids. */
    on: number[];
    /** Whether the trace clears after the roll. */
    clean: boolean;
  }[] = [
    { off: [10, 230], on: [420, 620], clean: false },
    { off: [10, 230], on: [Infinity, Infinity], clean: true },
  ];
  /** How much static shows between the scan lines once the picture has gone. */
  const HINT = 0.5;
  const NOISE = 12;
  const NOISE_SEED = 12;
  const noise: HTMLCanvasElement[] = [];
  function noiseFrames() {
    if (noise.length) return noise;
    const random = numbers(NOISE_SEED);
    for (let i = 0; i < NOISE; i++) {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 48;
      const x = context2d(c);
      const img = x.createImageData(c.width, c.height);
      for (let j = 0; j < c.width * c.height; j++) {
        const n = random();
        const v = 0.07 + 0.3 * n ** 1.5;
        const spark = Math.max(0, (n - 0.9) / 0.1) * 0.3;
        for (let k = 0; k < 3; k++) img.data[j * 4 + k] = Math.min(255, tint[k] * v + colours.spark[k] * spark);
        img.data[j * 4 + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      noise.push(c);
    }
    return noise;
  }

  interface Signal {
    glass: HTMLElement;
    under: HTMLCanvasElement;
    over: HTMLCanvasElement;
    underCtx: CanvasRenderingContext2D;
    overCtx: CanvasRenderingContext2D;
    roll: HTMLElement;
    trace: HTMLElement;
    w: number;
    h: number;
  }
  const signals = new Map<HTMLElement, Signal>();
  /** Shared: each glass clears and uses its own corner of it. */
  const scratch = document.createElement('canvas');
  scratch.width = scratch.height = 0;
  const scratchCtx = context2d(scratch);
  /** @param isWindow A window onto the painting, which stays on. */
  function signalOf(el: HTMLElement, isWindow: boolean): Signal | null {
    let s = signals.get(el);
    if (s) return s;
    const glass = el.querySelector<HTMLElement>('.c-pile__glass');
    if (!glass) return null;
    const box = glassOf(glass);
    const w = Math.max(1, Math.round(box.w * d));
    const h = Math.max(1, Math.round(box.h * d));
    const canvas = () => {
      const c = document.createElement('canvas');
      c.className = 'c-entrance__static';
      c.width = w;
      c.height = h;
      return c;
    };
    const roll = document.createElement('div');
    roll.className = 'c-entrance__roll';
    Object.assign(roll.style, box.layout);
    roll.append(...glass.childNodes);
    const trace = isWindow ? document.createElement('div') : (roll.cloneNode(true) as HTMLElement);
    trace.className = 'c-entrance__trace';
    trace.style.background = 'none';
    if (box.static) glass.style.position = 'relative';
    const under = canvas();
    const over = canvas();
    glass.append(under, trace, roll, over);
    /* Resizing clears it and resets its context, so each use sets what it needs. */
    if (scratch.width < w) scratch.width = w;
    if (scratch.height < h) scratch.height = h;
    s = { glass, under, over, underCtx: context2d(under), overCtx: context2d(over), roll, trace, w, h };
    signals.set(el, s);
    return s;
  }

  function drawFace(ctx: CanvasRenderingContext2D, w: number, h: number) {
    if (!face.complete || !face.naturalWidth) return;
    const fh = (w * 214) / 272;
    ctx.drawImage(face, 0, (h - fh) / 2 - 3 * d * unit, w, fh);
  }

  /** Static over [y0, y1): the dark glass and the snow at `gain`, with its slow bright band. */
  function snow(ctx: CanvasRenderingContext2D, s: Signal, clock: number, gain: number, y0 = 0, y1 = s.h, base = true) {
    const frames = noiseFrames();
    const x = clock / 33.3;
    const i = Math.floor(x);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y0, s.w, y1 - y0);
    ctx.clip();
    if (base) {
      ctx.fillStyle = dark;
      ctx.fillRect(0, y0, s.w, y1 - y0);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.imageSmoothingEnabled = true;
    for (let left = gain; left > 0; left -= 1) {
      ctx.globalAlpha = Math.min(1, left) * (1 - (x - i));
      ctx.drawImage(frames[i % NOISE], 0, 0, s.w, s.h);
      ctx.globalAlpha = Math.min(1, left) * (x - i);
      ctx.drawImage(frames[(i + 1) % NOISE], 0, 0, s.w, s.h);
    }
    const band = ((clock * 0.22 * d) % (s.h * 1.6)) - s.h * 0.3;
    const g = ctx.createLinearGradient(0, band - s.h * 0.3, 0, band + s.h * 0.3);
    g.addColorStop(0, rgba(tint, 0));
    g.addColorStop(0.5, rgba(tint, Math.min(1, 0.1 * gain)));
    g.addColorStop(1, rgba(tint, 0));
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, s.w, y1 - y0);
    ctx.restore();
  }

  /** The trace's scan lines, two stage units of every four, as entrance.css masks it. */
  let rows: CanvasPattern | null = null;
  function scanLines(ctx: CanvasRenderingContext2D) {
    if (!rows) {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = Math.max(2, Math.round(4 * d * unit));
      const x = context2d(c);
      x.fillRect(0, 0, 1, c.height / 2);
      rows = ctx.createPattern(c, 'repeat');
    }
    return rows as CanvasPattern;
  }

  function draw(el: HTMLElement, sg: number[]) {
    const [dt, clock, mode, isWindow] = sg;
    if (dt < 0) return;
    const G = SIGNAL[mode] ?? SIGNAL[0];
    const [f0, f1] = G.off;
    const [n0, n1] = G.on;
    const s = signalOf(el, Boolean(isWindow));
    if (!s) return;
    const under = s.underCtx;
    const over = s.overCtx;
    under.clearRect(0, 0, s.w, s.h);
    over.clearRect(0, 0, s.w, s.h);
    if (dt >= n1) {
      s.roll.style.opacity = '0';
      s.trace.style.opacity = '0';
      over.fillStyle = dark;
      over.fillRect(0, 0, s.w, s.h);
      drawFace(over, s.w, s.h);
      return;
    }
    if (isWindow || dt < f0) {
      s.roll.style.transform = '';
      s.roll.style.opacity = '1';
      s.trace.style.opacity = '0';
    } else {
      const carried = (at: number) => {
        const g = smooth(seg(at, 60, 360));
        let trace = Math.max(0.07, 0.5 * Math.exp(-at / 260));
        if (G.clean) trace *= 1 - smooth(seg(dt, f1, f1 + 200));
        s.trace.style.opacity = String(trace);
        under.fillStyle = dark;
        under.fillRect(0, 0, s.w, s.h);
        if (g <= 0) return;
        const x = scratchCtx;
        x.globalCompositeOperation = 'source-over';
        x.clearRect(0, 0, s.w, s.h);
        snow(x, s, clock, 1 - 0.45 * g, 0, s.h, false);
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = 0.32 * g;
        drawFace(x, s.w, s.h);
        x.globalAlpha = 1;
        x.globalCompositeOperation = 'destination-out';
        x.fillStyle = scanLines(x);
        x.fillRect(0, 0, s.w, s.h);
        under.save();
        under.globalCompositeOperation = 'lighter';
        under.globalAlpha = g * HINT;
        under.drawImage(scratch, 0, 0, s.w, s.h, 0, 0, s.w, s.h);
        under.restore();
      };
      if (dt < f1) {
        const bar = Math.round(s.h * 0.22);
        const shift = Math.round((s.h + bar) * smooth((dt - f0) / (f1 - f0)));
        carried(0);
        s.roll.style.opacity = '1';
        s.roll.style.transform = `translateY(${-shift / d}px)`;
        snow(over, s, clock, 1.7, Math.max(0, s.h - shift), Math.min(s.h, s.h - shift + bar));
      } else {
        carried(dt - f1);
        s.roll.style.opacity = '0';
      }
    }
    if (dt >= n0) {
      const o = smooth(seg(dt, n0, n1));
      const A = s.h * 0.92 * o;
      const cx = s.w / 2;
      const cy = s.h / 2;
      const half = s.w * 0.75;
      const lens = new Path2D();
      const steps = 24;
      for (let k = 0; k <= steps; k++) {
        const x = (k / steps) * s.w;
        const y = cy - A * (1 - ((x - cx) / half) ** 2);
        if (k === 0) lens.moveTo(x, y);
        else lens.lineTo(x, y);
      }
      for (let k = steps; k >= 0; k--) {
        const x = (k / steps) * s.w;
        lens.lineTo(x, cy + A * (1 - ((x - cx) / half) ** 2));
      }
      lens.closePath();
      over.save();
      over.clip(lens);
      over.fillStyle = dark;
      over.fillRect(0, 0, s.w, s.h);
      drawFace(over, s.w, s.h);
      over.restore();
      if (o > 0.004 && o < 0.996) {
        over.save();
        over.strokeStyle = rgba(colours.pink, 0.9);
        over.lineWidth = 2 * d;
        over.shadowColor = rgba(colours.pink, 0.55);
        over.shadowBlur = 6 * d;
        over.stroke(lens);
        over.restore();
      }
    }
  }

  const dispose = () => {
    for (const c of [...[...signals.values()].flatMap((g) => [g.under, g.over]), scratch, ...noise]) c.width = c.height = 0;
  };

  return { draw, dispose };
}
