type Rect = [number, number, number, number];

export function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2d canvas');
  return ctx;
}

function splitTop(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === '(') depth++;
    else if (list[i] === ')') depth--;
    else if (list[i] === ',' && depth === 0) {
      parts.push(list.slice(from, i).trim());
      from = i + 1;
    }
  }
  parts.push(list.slice(from).trim());
  return parts;
}

/** An angled gradient comes out vertical: 0deg bottom to top, any other angle top to bottom. */
export function verticalGradient(css: string, rect: Rect): ((ctx: CanvasRenderingContext2D) => CanvasGradient) | null {
  const inner = /^linear-gradient\((.*)\)$/.exec(css.trim())?.[1];
  if (!inner) return null;
  const parts = splitTop(inner);
  let up = false;
  if (/^to (top|bottom)$/.test(parts[0])) up = parts.shift() === 'to top';
  else if (/deg$/.test(parts[0])) up = parseFloat(parts.shift() ?? '180') % 360 === 0;
  const height = rect[3] - rect[1];
  const stops = parts.map((part) => {
    const at = /\s(-?[\d.]+)(%|px)$/.exec(part);
    const color = at ? part.slice(0, at.index).trim() : part;
    const where: number | null = at ? (at[2] === '%' ? Number(at[1]) / 100 : Number(at[1]) / height) : null;
    return { color, at: where };
  });
  if (stops.length < 2) return null;
  stops[0].at ??= 0;
  stops[stops.length - 1].at ??= 1;
  for (let i = 1; i < stops.length - 1; i++) {
    if (stops[i].at !== null) continue;
    let j = i;
    while (stops[j].at === null) j++;
    const a = stops[i - 1].at as number;
    const b = stops[j].at as number;
    for (let k = i; k < j; k++) stops[k].at = a + ((b - a) * (k - i + 1)) / (j - i + 1);
  }
  return (ctx) => {
    const g = ctx.createLinearGradient(0, up ? rect[3] : rect[1], 0, up ? rect[1] : rect[3]);
    for (const stop of stops) g.addColorStop(Math.min(1, Math.max(0, stop.at as number)), stop.color);
    return g;
  };
}
