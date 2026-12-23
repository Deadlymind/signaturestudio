import { describe, expect, it } from "vitest";
import { getsLost, heldWithin, kindOf, lookOf, type Pixels, pixelsOf, squareOf, withoutEdges } from "./cut";

/** A picture painted point by point. */
const paint = (width: number, height: number, colour: (x: number, y: number) => readonly number[]): Pixels => {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) data.set(colour(x, y), (y * width + x) * 4);
  return { data, width, height };
};
const nothing = [0, 0, 0, 0];

describe("the square of a photo", () => {
  it("is as large as the picture allows and lies around the chosen point", () => {
    expect(squareOf(400, 300, { zoom: 1, x: 0.5, y: 0.5 })).toEqual({ left: 50, top: 0, width: 300, height: 300 });
    expect(squareOf(400, 300, { zoom: 2, x: 0.5, y: 0.5 })).toEqual({ left: 125, top: 75, width: 150, height: 150 });
  });
  it("never reaches over the edge", () => {
    expect(squareOf(400, 300, { zoom: 2, x: 0, y: 1 })).toEqual({ left: 0, top: 150, width: 150, height: 150 });
    expect(squareOf(400, 300, { zoom: 0, x: 9, y: -9 })).toEqual({ left: 100, top: 0, width: 300, height: 300 });
  });
  it("answers at once when it is pulled back from the edge", () => {
    expect(heldWithin(400, 300, { zoom: 2, x: -3, y: 0.5 })).toEqual({ zoom: 2, x: 75 / 400, y: 0.5 });
  });
});

describe("the size of the file", () => {
  it("is twice what is shown at most, and nothing is enlarged", () => {
    expect(pixelsOf("photo", { left: 0, top: 0, width: 3000, height: 3000 })).toEqual({ width: 320, height: 320 });
    expect(pixelsOf("photo", { left: 0, top: 0, width: 120.4, height: 120.4 })).toEqual({ width: 120, height: 120 });
    expect(pixelsOf("banner", { left: 0, top: 0, width: 2400, height: 600 })).toEqual({ width: 1200, height: 300 });
    expect(pixelsOf("logo", { left: 0, top: 0, width: 5000, height: 1 })).toEqual({ width: 480, height: 1 });
  });
  it("guesses from the shape what a picture is for", () => {
    expect([kindOf(800, 800), kindOf(600, 900), kindOf(400, 100), kindOf(300, 120), kindOf(1200, 300)]).toEqual(["photo", "photo", "logo", "logo", "banner"]);
  });
});

describe("empty edges", () => {
  const inked = (x: number, y: number) => x >= 3 && x < 7 && y >= 2 && y < 4;
  it("are cut off when they are see-through or of one colour", () => {
    const box = { left: 3, top: 2, width: 4, height: 2 };
    expect(withoutEdges(paint(10, 8, (x, y) => (inked(x, y) ? [20, 30, 60, 255] : nothing)))).toEqual(box);
    expect(withoutEdges(paint(10, 8, (x, y) => (inked(x, y) ? [20, 30, 60, 255] : [252, 254, 253, 255])))).toEqual(box);
  });
  it("stay when the corners differ or nothing would be left", () => {
    const whole = { left: 0, top: 0, width: 10, height: 8 };
    expect(withoutEdges(paint(10, 8, (x) => (x > 5 ? [0, 0, 0, 255] : [255, 255, 255, 255])))).toEqual(whole);
    expect(withoutEdges(paint(10, 8, () => nothing))).toEqual(whole);
  });
});

describe("a logo in the dark", () => {
  const letters = (colour: readonly number[], ground: readonly number[]) => lookOf(paint(20, 20, (x) => (x % 3 ? ground : colour)));
  it("gets lost when it is dark and one can look through it", () => {
    expect(getsLost(letters([20, 30, 60, 255], nothing))).toBe(true);
    expect(getsLost(letters([240, 240, 255, 255], nothing))).toBe(false);
    expect(getsLost(letters([20, 30, 60, 255], [255, 255, 255, 255]))).toBe(false);
  });
});
