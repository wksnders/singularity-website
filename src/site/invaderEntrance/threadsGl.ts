import type { Rgb } from './palette';
import { eachLit, LEVELS, THREAD_LOOK, type ThreadLook, type Threads } from './threads';

/* A step's coverage is the most any segment gives a px, so overlaps light once, as in 2D. */

const VERTEX = `#version 300 es
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 ends;
layout(location = 2) in float group;
layout(location = 3) in float halves;
uniform float u_from;
uniform float u_to;
uniform float u_base;
uniform float u_scale;
uniform vec2 u_size;
out vec2 v_p;
flat out vec4 v_seg;
flat out float v_half;
flat out int v_slot;
void main() {
  if (group < u_from || group >= u_to) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  v_half = halves * 0.25 * u_scale;
  v_slot = int(group - u_base);
  vec2 a = ends.xy * u_scale;
  vec2 b = ends.zw * u_scale;
  vec2 d = b - a;
  float len = length(d);
  vec2 t = len > 1e-4 ? d / len : vec2(1.0, 0.0);
  vec2 n = vec2(-t.y, t.x);
  float r = v_half + 1.0;
  vec2 p = mix(a, b, corner.x) + t * r * (corner.x * 2.0 - 1.0) + n * r * corner.y;
  v_p = p;
  v_seg = vec4(a, b);
  gl_Position = vec4(p.x / u_size.x * 2.0 - 1.0, 1.0 - p.y / u_size.y * 2.0, 0.0, 1.0);
}`;

const COVER = `#version 300 es
precision highp float;
in vec2 v_p;
flat in vec4 v_seg;
flat in float v_half;
flat in int v_slot;
out vec4 o;
void main() {
  vec2 pa = v_p - v_seg.xy;
  vec2 ba = v_seg.zw - v_seg.xy;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
  o = vec4(equal(ivec4(v_slot), ivec4(0, 1, 2, 3))) * clamp(v_half + 0.5 - length(pa - ba * h), 0.0, 1.0);
}`;

const LAY = `#version 300 es
precision highp float;
flat in int v_slot;
uniform sampler2D u_cover;
uniform vec4 u_colour;
out vec4 o;
void main() {
  float c = dot(texelFetch(u_cover, ivec2(gl_FragCoord.xy), 0), vec4(equal(ivec4(v_slot), ivec4(0, 1, 2, 3))));
  if (c <= 0.0) discard;
  o = u_colour * c;
}`;

interface Layer {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  cover: WebGLProgram;
  lay: WebGLProgram;
  where: Record<'from' | 'to' | 'base' | 'scale' | 'size', WebGLUniformLocation | null>[];
  colour: WebGLUniformLocation | null;
  target: { texture: WebGLTexture; frame: WebGLFramebuffer; w: number; h: number } | null;
  quad: WebGLBuffer;
  groups: WebGLBuffer;
  /** Uploaded once per set of threads, with older sets let go. */
  ends: Map<Threads, { vao: WebGLVertexArrayObject; buffers: WebGLBuffer[] }>;
  blank: boolean;
}

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram | null {
  const p = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
    if (import.meta.env.DEV && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn('entrance: a threads shader did not compile; the threads are drawn in 2D', gl.getShaderInfoLog(s));
  }
  gl.linkProgram(p);
  if (gl.getProgramParameter(p, gl.LINK_STATUS)) return p;
  if (import.meta.env.DEV) console.warn('entrance: a threads program did not link; the threads are drawn in 2D', gl.getProgramInfoLog(p));
  return null;
}

function layerOf(canvas: HTMLCanvasElement): Layer | null {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, depth: false, stencil: true, preserveDrawingBuffer: false });
  if (!gl) return null;
  const cover = program(gl, VERTEX, COVER);
  const lay = program(gl, VERTEX, LAY);
  const quad = gl.createBuffer();
  const groups = gl.createBuffer();
  if (!cover || !lay || !quad || !groups) return null;
  /* A segment's quad: along it from 0 to 1, across it from -1 to 1. */
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const where = [cover, lay].map((p) => ({ from: gl.getUniformLocation(p, 'u_from'), to: gl.getUniformLocation(p, 'u_to'), base: gl.getUniformLocation(p, 'u_base'), scale: gl.getUniformLocation(p, 'u_scale'), size: gl.getUniformLocation(p, 'u_size') }));
  gl.useProgram(lay);
  gl.uniform1i(gl.getUniformLocation(lay, 'u_cover'), 0);
  return { canvas, gl, cover, lay, where, colour: gl.getUniformLocation(lay, 'u_colour'), target: null, quad, groups, ends: new Map(), blank: true };
}

/** `widen`: how much wider than the thread this layer draws it. */
function vaoOf(layer: Layer, th: Threads, widen: number) {
  const known = layer.ends.get(th);
  if (known) return known.vao;
  const { gl } = layer;
  for (const [old, { vao, buffers }] of layer.ends) {
    if (layer.ends.size < 2) break;
    gl.deleteVertexArray(vao);
    buffers.forEach((b) => gl.deleteBuffer(b));
    layer.ends.delete(old);
  }
  const vao = gl.createVertexArray() as WebGLVertexArrayObject;
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, layer.quad);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const ends = gl.createBuffer() as WebGLBuffer;
  gl.bindBuffer(gl.ARRAY_BUFFER, ends);
  gl.bufferData(gl.ARRAY_BUFFER, th.segments, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 0);
  gl.vertexAttribDivisor(1, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, layer.groups);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(2, 1);
  /* Each segment's width in half px, rounded as drawThreads rounds it. */
  const halves = new Float32Array(th.count);
  for (let i = 0; i < th.count; i++) halves[i] = Math.max(1, Math.round(Math.max(1, th.segments[i * 6 + 4]) * widen * 2));
  const widths = gl.createBuffer() as WebGLBuffer;
  gl.bindBuffer(gl.ARRAY_BUFFER, widths);
  gl.bufferData(gl.ARRAY_BUFFER, halves, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(3, 1);
  gl.bindVertexArray(null);
  layer.ends.set(th, { vao, buffers: [ends, widths] });
  return vao;
}

/** One coverage px per canvas px, made again when the canvas is resized. */
function targetOf(layer: Layer) {
  const { gl, canvas } = layer;
  const t = layer.target;
  if (t && t.w === canvas.width && t.h === canvas.height) return t;
  if (t) {
    gl.deleteTexture(t.texture);
    gl.deleteFramebuffer(t.frame);
  }
  const texture = gl.createTexture() as WebGLTexture;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
  const frame = gl.createFramebuffer() as WebGLFramebuffer;
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return (layer.target = { texture, frame, w: canvas.width, h: canvas.height });
}

export interface ThreadsGl {
  canvases: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement];
  /** As drawThreads. */
  draw(th: Threads, clock: number, scales: [number, number, number], colours: [Rgb, Rgb, Rgb]): void;
  clear(): void;
  /** False once the browser has taken a context back. */
  live(): boolean;
  /** Gives the contexts back: all three, or the one numbered. */
  dispose(layer?: number): void;
}

/** Null if WebGL 2 cannot draw on all three, leaving canvases that refuse a 2d context. */
export function createThreadsGl(canvases: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement], look: ThreadLook = THREAD_LOOK): ThreadsGl | null {
  const layers: Layer[] = [];
  for (const c of canvases) {
    const layer = layerOf(c);
    if (!layer) return null;
    layers.push(layer);
  }
  return threadsOf(canvases, layers, look);
}

/** As createThreadsGl, one canvas's context after each `pause`. */
export async function buildThreadsGl(canvases: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement], pause: () => Promise<void>, look: ThreadLook = THREAD_LOOK): Promise<ThreadsGl | null> {
  const layers: Layer[] = [];
  for (const c of canvases) {
    await pause();
    const layer = layerOf(c);
    if (!layer) return null;
    layers.push(layer);
  }
  return threadsOf(canvases, layers, look);
}

function threadsOf(canvases: [HTMLCanvasElement, HTMLCanvasElement, HTMLCanvasElement], layers: Layer[], look: ThreadLook): ThreadsGl {
  let ids = new Float32Array(0);
  /* For each layer, its brightness steps in the order each first appears. */
  const order: number[][] = [[], [], []];
  const idOf = [new Int8Array(LEVELS + 1), new Int8Array(LEVELS + 1), new Int8Array(LEVELS + 1)];

  function group(layer: number, i: number, count: number, level: number) {
    if (level <= 0) return;
    let id = idOf[layer][level];
    if (id < 0) {
      id = idOf[layer][level] = order[layer].length;
      order[layer].push(level);
    }
    ids[layer * count + i] = id;
  }

  function clear(layer: Layer) {
    if (layer.blank) return;
    const { gl } = layer;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, layer.canvas.width, layer.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    layer.blank = true;
  }

  function draw(th: Threads, clock: number, scales: [number, number, number], colours: [Rgb, Rgb, Rgb]) {
    const n = th.count;
    if (ids.length < n * 3) ids = new Float32Array(n * 3);
    ids.fill(-1, 0, n * 3);
    for (let l = 0; l < 3; l++) {
      order[l].length = 0;
      idOf[l].fill(-1);
    }
    const any = eachLit(th, clock, look, (i, glow, tip, core) => {
      group(2, i, n, core);
      group(0, i, n, glow);
      group(1, i, n, tip);
    });
    if (!any) {
      layers.forEach(clear);
      return;
    }

    layers.forEach((layer, l) => {
      const levels = order[l];
      if (!levels.length) return clear(layer);
      const { gl, canvas, where } = layer;
      /* Twice as wide for the glow and tips, as drawThreads draws them. */
      const vao = vaoOf(layer, th, l === 2 ? 1 : 2);
      const target = targetOf(layer);
      gl.bindBuffer(gl.ARRAY_BUFFER, layer.groups);
      gl.bufferData(gl.ARRAY_BUFFER, ids.subarray(l * n, l * n + n), gl.STREAM_DRAW);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clearStencil(0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.stencilFunc(gl.EQUAL, 0, 0xff);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      for (const [p, u] of [[layer.cover, where[0]], [layer.lay, where[1]]] as const) {
        gl.useProgram(p);
        gl.uniform1f(u.scale, scales[l]);
        gl.uniform2f(u.size, canvas.width, canvas.height);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.bindVertexArray(vao);
      const [r, g, b] = colours[l];
      for (let base = 0; base < levels.length; base += 4) {
        /* Four steps' coverage, one to a channel: the most any of a step's segments gives each px. */
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.frame);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.STENCIL_TEST);
        gl.blendEquation(gl.MAX);
        gl.useProgram(layer.cover);
        gl.uniform1f(where[0].from, base);
        gl.uniform1f(where[0].to, base + 4);
        gl.uniform1f(where[0].base, base);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.enable(gl.STENCIL_TEST);
        gl.blendEquation(gl.FUNC_ADD);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(layer.lay);
        gl.uniform1f(where[1].base, base);
        for (let id = base; id < Math.min(base + 4, levels.length); id++) {
          const a = levels[id] / LEVELS;
          gl.clear(gl.STENCIL_BUFFER_BIT);
          gl.uniform1f(where[1].from, id);
          gl.uniform1f(where[1].to, id + 1);
          gl.uniform4f(layer.colour, (r / 255) * a, (g / 255) * a, (b / 255) * a, a);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
        }
      }
      gl.bindVertexArray(null);
      gl.disable(gl.STENCIL_TEST);
      layer.blank = false;
    });
  }

  function dispose(layer?: number) {
    for (const { gl } of layer === undefined ? layers : layers.slice(layer, layer + 1)) gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  return { canvases, draw, clear: () => layers.forEach(clear), live: () => layers.every(({ gl }) => !gl.isContextLost()), dispose };
}
