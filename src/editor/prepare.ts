// Turns a picture from this device into one that is ready for a signature. Whatever is cut away,
// and what a phone writes into its photos about place and time, is not in the new file.
import { type Box, getsLost, type Hold, lookOf, MOST_BYTES, pixelsOf, squareOf, withoutEdges } from "@/engine/cut";
import type { PictureKind } from "@/engine/types";
import { picture } from "@/kit";

export interface Wishes {
  kind: PictureKind;
  hold: Hold;
  /** Cut off the empty edge. */
  trim: boolean;
  /** Put white behind it. */
  ground: boolean;
}
export interface Made {
  /** As a data address. */
  data: string;
  file: Blob;
  width: number;
  height: number;
}

function canvasOf(width: number, height: number): { canvas: HTMLCanvasElement; brush: CanvasRenderingContext2D } {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const brush = canvas.getContext("2d", { willReadFrequently: true });
  if (!brush) throw new Error("This browser has no canvas.");
  brush.imageSmoothingQuality = "high";
  return { canvas, brush };
}

export interface Seen {
  /** What is left without the empty edge, in the points of the picture. */
  edges: Box;
  /** Whether the edge is worth a question. */
  hasEdges: boolean;
  /** One can see through it. */
  open: boolean;
  /** It would disappear on dark paper. */
  lost: boolean;
}

/** Looks a picture over once. A small copy is enough for that. */
export function lookOver(image: HTMLImageElement): Seen {
  const { naturalWidth: width, naturalHeight: height } = image;
  const small = Math.min(1, 900 / Math.max(width, height));
  const { canvas, brush } = canvasOf(width * small, height * small);
  brush.drawImage(image, 0, 0, canvas.width, canvas.height);
  const pixels = brush.getImageData(0, 0, canvas.width, canvas.height);
  const found = withoutEdges(pixels);
  const [across, down] = [width / canvas.width, height / canvas.height];
  const edges = { left: found.left * across, top: found.top * down, width: found.width * across, height: found.height * down };
  const look = lookOf(pixels);
  return { edges, hasEdges: edges.width * edges.height < width * height * 0.94, open: look.open, lost: getsLost(look) };
}

const addressOf = (file: Blob): Promise<string> =>
  new Promise((done, failed) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = () => failed(reader.error);
    reader.readAsDataURL(file);
  });

export async function prepare(image: HTMLImageElement, seen: Seen, { kind, hold, trim, ground }: Wishes): Promise<Made> {
  const { naturalWidth, naturalHeight } = image;
  const box = kind === "photo" ? squareOf(naturalWidth, naturalHeight, hold) : trim ? seen.edges : { left: 0, top: 0, width: naturalWidth, height: naturalHeight };
  const { width, height } = pixelsOf(kind, box);
  // White needs a little air around the letters, or it looks like a mistake.
  const air = ground && seen.open && kind === "logo" ? Math.round(Math.min(width, height) * 0.14) : 0;
  const { canvas, brush } = canvasOf(width + 2 * air, height + 2 * air);
  if (ground && seen.open) {
    brush.fillStyle = "#ffffff";
    brush.fillRect(0, 0, canvas.width, canvas.height);
  }
  brush.drawImage(image, box.left, box.top, box.width, box.height, air, air, width, height);
  const open = seen.open && !ground;
  let file = open || kind === "logo" ? await picture(canvas, "image/png") : null;
  if (!open && (!file || file.size > MOST_BYTES)) {
    // The best quality that is still light enough. A photo in this size nearly always takes the first.
    for (const quality of [0.88, 0.8, 0.7, 0.6]) {
      file = await picture(canvas, "image/jpeg", quality);
      if (file.size <= MOST_BYTES) break;
    }
  }
  if (!file) throw new Error("No picture was made.");
  return { data: await addressOf(file), file, width: canvas.width, height: canvas.height };
}
