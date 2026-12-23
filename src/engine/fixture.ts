// For tests: the lines of the example, with pictures that lie on the person's own website.
import { sampleConfig } from "./sample";
import type { SignatureConfig } from "./types";

export const PHOTO = "https://pigeon.example/wren.png";
export const LOGO = "https://pigeon.example/logo.png";
export const BANNER = "https://pigeon.example/homing-season.png";

export function wren(): SignatureConfig {
  const config = sampleConfig();
  return { ...config, details: { ...config.details, photoUrl: PHOTO, logoUrl: LOGO }, banner: { ...config.banner, imageUrl: BANNER } };
}
