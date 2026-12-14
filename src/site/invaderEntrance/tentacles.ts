import { context2d } from './canvas';
import { rgba, type Palette } from './palette';
import { FIGURE } from './sizes';
import { numbers } from './threads';

/** Figure px: how far down his tentacles reach as he lifts off, and once grown. */
const REACH = [600, 810];
const GROW_MS = 1600;
/** Ms of the run's clock between two changes of the glitch: every 4th frame at 60 a second. */
export const STEP_MS = 4000 / 60;
/** Figure px unless said, with [least, more] pairs. */
const LOOK = {
  /** Above this he is drawn whole, below it in bands. */
  body: 560,
  /** The bands' columns, x0 to x1. */
  columns: [
    [0, 330],
    [330, 600],
    [600, 960],
  ],
  /** A band's height, [least, more]. */
  bandHeight: [12, 24],
  /** A band's shift at full shake: [at any height, more near his reach]. */
  bandShift: [3, 30],
  /** Px above his reach where a band starts to shift more. */
  nearReach: 90,
  /** Across, unmirrored: where his two lower tentacles end. */
  tips: [170, 740],
  /** Tears each tip opens. */
  tearsPerTip: 3,
  /** How many times as fast as he grows a tear opens. */
  openRate: 1.5,
  /** The share of his growth each next tear waits. */
  openLag: 0.25,
  /** A tear's width. */
  width: [80, 150],
  /** The share of its width it has, [just open, more as it opens]. */
  widthOpen: [0.3, 0.7],
  /** A tear's height. */
  height: [10, 12],
  /** The share of its height it has, [just open, more as it opens]. */
  heightOpen: [0.6, 0.4],
  /** How far a tear may sit from its tip, across. */
  offset: 80,
  /** A tear's shake per step, across and down. */
  shake: [10, 6],
  /** The first tear's top, above his reach. */
  rowTop: 40,
  /** How far below it each next tear sits. */
  rowGap: 30,
  /** Corners on each of a tear's jagged ends. */
  jagCorners: 3,
  /** How far in a corner can go, as a share of the tear's width. */
  jag: 0.2,
  /** The code's line height, as a share of the tear's. */
  codeHeight: 0.9,
  /** Atlas px: the code's scroll per step, its offset per tear, and its wrap. */
  scroll: [13, 37, 600],
  /** The whole set's opacity. */
  alpha: 0.8,
  /** The code's opacity within it. */
  codeAlpha: 0.65,
  /** The slit's dark's opacity within it. */
  darkAlpha: 0.9,
  /** The glow's opacity within it. */
  glowAlpha: 0.6,
  /** The glow's spread, [least, more as he grows]. */
  glow: [5, 6],
  /** Spreads the glow reaches past a tear, [across, down]. */
  glowReach: [2, 1.5],
  /** The bands' seed per step: [times, plus]. */
  bandSeed: [7919, 1],
  /** A tear's fixed seed: [base, per tip, mirrored]. */
  fixedSeed: [77, 5, 50],
  /** A tear's shake seed per step: [times, per tip, mirrored]. */
  shakeSeed: [31, 7, 500],
} as const;
const CODE_LINES = 6;
const CODE_LINE_PX = 40;
const CODE_FONT_PX = 30;

export interface FlightArt {
  code: HTMLCanvasElement;
  glow: HTMLCanvasElement;
  shade: HTMLCanvasElement;
}
/** Shade px: the shadow's sprite, and the blurred box inside it its margin leaves. */
export const SHADE = { w: 160, h: 140, margin: 24 };

const HEX = '0123456789ABCDEF';

function codeLine(next: () => number, words: number) {
  let line = '';
  for (let i = 0; i < words; i++) line += `${next() < 0.7 ? HEX[Math.floor(next() * 16)] + HEX[Math.floor(next() * 16)] : '01'} `;
  return line;
}

const fontOf = (family: string) => `400 ${CODE_FONT_PX}px ${family}`;

/** Checks with the code's characters, since a face loads only for characters in its range. */
export function codeFamily(family: string): string {
  return document.fonts.check(fontOf(family), HEX) ? family : family.slice(family.indexOf(',') + 1).trim();
}

/** Settles once `family`'s first face has loaded or failed. */
export const codeFontLoaded = (family: string): Promise<void> => document.fonts.load(fontOf(family), HEX).then(
  () => undefined,
  () => undefined,
);

export function codeArt(colours: Palette, family: string): HTMLCanvasElement {
  const code = document.createElement('canvas');
  code.width = 2048;
  code.height = CODE_LINES * CODE_LINE_PX;
  const c = context2d(code);
  c.font = fontOf(family);
  c.textBaseline = 'middle';
  c.fillStyle = rgba(colours.code);
  c.shadowColor = rgba(colours.codeGlow, 0.8);
  c.shadowBlur = 8;
  const next = numbers(77);
  for (let i = 0; i < CODE_LINES; i++) c.fillText(codeLine(next, 40), 8, (i + 0.5) * CODE_LINE_PX);
  return code;
}

export function flightArt(colours: Palette, family: string): FlightArt {
  const code = codeArt(colours, family);
  const glow = document.createElement('canvas');
  glow.width = 160;
  glow.height = 64;
  const g = context2d(glow);
  g.fillStyle = rgba(colours.pink);
  g.shadowColor = rgba(colours.pink);
  g.shadowBlur = 16;
  g.fillRect(32, 24, 96, 16);
  const shade = document.createElement('canvas');
  shade.width = SHADE.w;
  shade.height = SHADE.h;
  const sh = context2d(shade);
  /* Only the box's shadow lands on the sprite: the box itself is drawn off it. */
  sh.shadowColor = rgba(colours.shadow);
  sh.shadowBlur = 16;
  sh.shadowOffsetX = SHADE.w * 2;
  sh.fillRect(SHADE.margin - SHADE.w * 2, SHADE.margin, SHADE.w - 2 * SHADE.margin, SHADE.h - 2 * SHADE.margin);
  return { code, glow, shade };
}

/** Changes only at a step, so `key` names a drawing that serves the whole step. */
export function glitchAt(t: number, liftAt: number, on: number, calm: number) {
  const step = Math.floor(t / STEP_MS);
  const level = Math.round(on * calm * 8) / 8;
  const grow = Math.min(1, Math.max(0, (step * STEP_MS - liftAt) / GROW_MS));
  const reachNow = REACH[0] + (REACH[1] - REACH[0]) * grow;
  /* His tentacles show to the file's end except while the glitch is on. */
  const reach = FIGURE.h + (reachNow - FIGURE.h) * level;
  return { step, grow, reach, shake: level * Math.min(1, grow * 3), tears: level, key: `${step}:${level}` };
}

export type Glitch = ReturnType<typeof glitchAt>;

const sizeOf = (img: CanvasImageSource) => (img instanceof HTMLImageElement ? [img.naturalWidth, img.naturalHeight] : [(img as HTMLCanvasElement).width, (img as HTMLCanvasElement).height]);

/** Figure px, with nothing below `g.reach`. */
export function drawBanded(into: CanvasRenderingContext2D, img: CanvasImageSource, g: Glitch) {
  const [iw, ih] = sizeOf(img);
  const sx = iw / FIGURE.w;
  const sy = ih / FIGURE.h;
  into.drawImage(img, 0, 0, iw, LOOK.body * sy, 0, 0, FIGURE.w, LOOK.body);
  const next = numbers(g.step * LOOK.bandSeed[0] + LOOK.bandSeed[1]);
  const bottom = Math.min(FIGURE.h, g.reach);
  for (const [x0, x1] of LOOK.columns) {
    for (let y: number = LOOK.body; y < bottom; ) {
      const y1 = Math.min(bottom, y + LOOK.bandHeight[0] + Math.round(next() * LOOK.bandHeight[1]));
      const near = Math.max(0, 1 - (bottom - y1) / LOOK.nearReach);
      const dx = (next() - 0.5) * (LOOK.bandShift[0] + LOOK.bandShift[1] * near) * g.shake;
      into.drawImage(img, x0 * sx, y * sy, (x1 - x0) * sx, (y1 - y) * sy, x0 + dx, y, x1 - x0, y1 - y);
      y = y1;
    }
  }
}

/** Clears `into`, then draws his glitched figure and its tears, mirrored all but the code. */
export function drawGlitched(into: CanvasRenderingContext2D, img: CanvasImageSource, g: Glitch, art: FlightArt | null, colours: Palette, mirrored: boolean) {
  into.setTransform(1, 0, 0, 1, 0, 0);
  into.clearRect(0, 0, FIGURE.w, FIGURE.h);
  if (mirrored) into.setTransform(-1, 0, 0, 1, FIGURE.w, 0);
  drawBanded(into, img, g);
  into.setTransform(1, 0, 0, 1, 0, 0);
  if (art) drawTears(into, art, colours, g, mirrored);
}

/** Draws behind `into`'s contents, in figure px, unmirrored even for a mirrored figure. */
export function drawTears(into: CanvasRenderingContext2D, art: FlightArt, colours: Palette, g: Glitch, mirrored: boolean) {
  if (g.tears <= 0 || g.grow <= 0) return;
  into.save();
  into.globalCompositeOperation = 'destination-over';
  LOOK.tips.forEach((x0, tip) => {
    const tx = mirrored ? FIGURE.w - x0 : x0;
    /* Only a tear's shake and code change from step to step. */
    const fixed = numbers(LOOK.fixedSeed[0] + tip * LOOK.fixedSeed[1] + (mirrored ? LOOK.fixedSeed[2] : 0));
    const shake = numbers(g.step * LOOK.shakeSeed[0] + tip * LOOK.shakeSeed[1] + (mirrored ? LOOK.shakeSeed[2] : 0));
    for (let k = 0; k < LOOK.tearsPerTip; k++) {
      const [fw, fh, fx, fl] = [fixed(), fixed(), fixed(), fixed()];
      const open = Math.min(1, Math.max(0, g.grow * LOOK.openRate - k * LOOK.openLag));
      if (open <= 0) continue;
      const w = (LOOK.width[0] + fw * LOOK.width[1]) * (LOOK.widthOpen[0] + LOOK.widthOpen[1] * open);
      const h = (LOOK.height[0] + fh * LOOK.height[1]) * (LOOK.heightOpen[0] + LOOK.heightOpen[1] * open);
      const x = tx - w / 2 + (fx - 0.5) * LOOK.offset + (shake() - 0.5) * LOOK.shake[0];
      const y = g.reach - LOOK.rowTop + k * LOOK.rowGap + (shake() - 0.5) * LOOK.shake[1];
      /* Drawn behind, so the code goes first, then the slit's dark, then its glow. */
      into.save();
      into.beginPath();
      const corners = LOOK.jagCorners;
      for (let j = 0; j <= corners; j++) into.lineTo(x + shake() * LOOK.jag * w, y + (h * j) / corners);
      for (let j = corners; j >= 0; j--) into.lineTo(x + w - shake() * LOOK.jag * w, y + (h * j) / corners);
      into.closePath();
      into.clip();
      const scale = (h * LOOK.codeHeight) / CODE_FONT_PX;
      const line = Math.floor(fl * CODE_LINES);
      const scroll = (g.step * LOOK.scroll[0] + k * LOOK.scroll[1]) % LOOK.scroll[2];
      const srcW = Math.min(art.code.width - scroll, w / scale);
      into.globalAlpha = g.tears * LOOK.alpha * LOOK.codeAlpha;
      into.drawImage(art.code, scroll, line * CODE_LINE_PX, srcW, CODE_LINE_PX, x, y + h / 2 - (CODE_LINE_PX * scale) / 2, srcW * scale, CODE_LINE_PX * scale);
      into.globalAlpha = g.tears * LOOK.alpha * LOOK.darkAlpha;
      into.fillStyle = rgba(colours.glass);
      into.fillRect(x, y, w, h);
      into.restore();
      const spread = LOOK.glow[0] + LOOK.glow[1] * g.grow;
      into.globalAlpha = g.tears * LOOK.alpha * LOOK.glowAlpha;
      const [across, down] = LOOK.glowReach;
      into.drawImage(art.glow, x - spread * across, y - spread * down, w + spread * across * 2, h + spread * down * 2);
    }
  });
  into.restore();
}
