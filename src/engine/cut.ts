// How a picture is cut for its place in a signature: the arithmetic, without a canvas.
import type { PictureKind } from "./types";

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
/** How somebody holds the picture: enlarged, and which point of it is in the middle (0 to 1). */
export interface Hold {
  zoom: number;
  x: number;
  y: number;
}

/** Twice the largest width each of them can have, so that it stays sharp whatever is chosen later. */
export const MOST_PIXELS: Record<PictureKind, number> = { photo: 320, logo: 480, banner: 1200 };
export const MOST_ZOOM = 5;
/** What a picture in a signature should not weigh more than. */
export const MOST_BYTES = 100_000;

const between = (n: number, least: number, most: number): number => Math.min(Math.max(n, least), Math.max(least, most));

/** The square of a photo that stays. It never reaches over the edge. */
export function squareOf(width: number, height: number, { zoom, x, y }: Hold): Box {
  const side = Math.min(width, height) / between(zoom, 1, MOST_ZOOM);
  return { left: between(x * width - side / 2, 0, width - side), top: between(y * height - side / 2, 0, height - side), width: side, height: side };
}

/** The same hold with its middle where the square really is, so that a drag back answers at once. */
export function heldWithin(width: number, height: number, hold: Hold): Hold {
  const box = squareOf(width, height, hold);
  return { zoom: between(hold.zoom, 1, MOST_ZOOM), x: (box.left + box.width / 2) / width, y: (box.top + box.height / 2) / height };
}

/** The size the file gets. Nothing is enlarged: that would only add bytes. */
export function pixelsOf(kind: PictureKind, box: Box): { width: number; height: number } {
  const width = Math.max(1, Math.min(MOST_PIXELS[kind], Math.round(box.width)));
  return { width, height: Math.max(1, Math.round((width * box.height) / box.width)) };
}

/** A guess from its shape: a square is somebody's face, a long strip is a banner. */
export function kindOf(width: number, height: number): PictureKind {
  const shape = width / height;
  if (shape >= 2.8 && width >= 500) return "banner";
  return shape > 1.55 ? "logo" : "photo";
}

export interface Pixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

/** What is left when the empty edge is cut off: everything see-through, or in the colour of the corners. */
export function withoutEdges({ data, width, height }: Pixels): Box {
  const whole = { left: 0, top: 0, width, height };
  const corner = [data[0], data[1], data[2], data[3]];
  const last = (width * height - 1) * 4;
  const alike = (at: number) => (corner[3] < 16 ? data[at + 3] < 16 : Math.abs(data[at] - corner[0]) + Math.abs(data[at + 1] - corner[1]) + Math.abs(data[at + 2] - corner[2]) < 30 && data[at + 3] > 239);
  // Without a common ground there is no edge to speak of.
  if (![(width - 1) * 4, last - (width - 1) * 4, last].every(alike)) return whole;
  let [left, top, right, bottom] = [width, height, -1, -1];
  for (let y = 0, at = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1, at += 4) {
      if (alike(at)) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      bottom = y;
    }
  }
  return right < 0 ? whole : { left, top, width: right - left + 1, height: bottom - top + 1 };
}

/** Whether one can look through it, and how light the rest of it is, from 0 to 1. */
export function lookOf({ data }: Pixels): { open: boolean; light: number } {
  let [clear, weight, sum] = [0, 0, 0];
  for (let at = 0; at < data.length; at += 4) {
    const alpha = data[at + 3] / 255;
    if (alpha < 0.98) clear += 1;
    weight += alpha;
    sum += (alpha * (0.2126 * data[at] + 0.7152 * data[at + 1] + 0.0722 * data[at + 2])) / 255;
  }
  return { open: clear > data.length / 4 / 200, light: weight ? sum / weight : 1 };
}

/** Dark letters on nothing disappear as soon as a mail program turns its paper dark. */
export const getsLost = ({ open, light }: { open: boolean; light: number }): boolean => open && light < 0.32;
