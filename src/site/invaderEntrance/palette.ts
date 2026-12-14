export type Rgb = [number, number, number];

export function palette() {
  const style = getComputedStyle(document.documentElement);
  const rgb = (name: string): Rgb => {
    const [r = 0, g = 0, b = 0] = style.getPropertyValue(name).split(',').map(Number);
    return [r, g, b];
  };
  return {
    glass: rgb('--rgb-entrance-glass'),
    violet: rgb('--rgb-entrance-violet'),
    pink: rgb('--rgb-entrance-pink'),
    spark: rgb('--rgb-entrance-spark'),
    thread: rgb('--rgb-entrance-thread'),
    threadGlow: rgb('--rgb-entrance-thread-glow'),
    threadTip: rgb('--rgb-entrance-thread-tip'),
    shadow: rgb('--rgb-entrance-shadow'),
    code: rgb('--rgb-entrance-code'),
    codeGlow: rgb('--rgb-invader-type-glow'),
  };
}

export type Palette = ReturnType<typeof palette>;

export const rgba = ([r, g, b]: Rgb, a = 1): string => `rgba(${r}, ${g}, ${b}, ${a})`;
