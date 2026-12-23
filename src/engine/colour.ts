// Colours as mail programs know them: #RRGGBB, nothing else.
type Rgb = [number, number, number];

export const isColour = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

export function rgbOf(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const hexOf = (rgb: readonly number[]): string =>
  `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;

/** `hex` on the way to `toward`, 0 to 1. For tints without transparency, which mail programs do not share. */
export function mix(hex: string, toward: string, amount: number): string {
  const to = rgbOf(toward);
  return hexOf(rgbOf(hex).map((v, i) => v + (to[i] - v) * amount));
}

/** Relative luminance as defined by WCAG 2. */
export function luminance(hex: string): number {
  const [r, g, b] = rgbOf(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** From 1 (the same) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

/** White or near black, whichever is easier to read on this colour. White wins as long as it is readable. */
export const textOn = (ground: string): string => {
  const white = contrast("#FFFFFF", ground);
  return white >= 4.5 || white >= contrast("#111827", ground) ? "#FFFFFF" : "#111827";
};

export function hslOf(hex: string): Rgb {
  const [r, g, b] = rgbOf(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

export function fromHsl([h, s, l]: Rgb): string {
  const a = s * Math.min(l, 1 - l);
  const at = (n: number) => {
    const k = (n + h / 30) % 12;
    return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
  };
  return hexOf([at(0), at(8), at(4)]);
}

/** The nearest lighter or darker version of a colour that passes, or null when no version does. */
export function nearest(hex: string, passes: (candidate: string) => boolean): string | null {
  if (passes(hex)) return hex;
  const [h, s, l] = hslOf(hex);
  for (let step = 1; step <= 100; step += 1) {
    for (const next of [l - step / 100, l + step / 100]) {
      if (next < 0 || next > 1) continue;
      const candidate = fromHsl([h, s, next]);
      if (passes(candidate)) return candidate;
    }
  }
  return null;
}
