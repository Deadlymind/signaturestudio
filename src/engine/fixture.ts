// For tests: the lines of the example as if they were somebody's own, with pictures on their website and pages of their own.
import { sampleConfig } from "./sample";
import type { SignatureConfig } from "./types";

export const PHOTO = "https://pigeon.example/wren.png";
export const LOGO = "https://pigeon.example/logo.png";
export const BANNER = "https://pigeon.example/homing-season.png";

export function wren(): SignatureConfig {
  const config = sampleConfig();
  const socials = config.socials.map((one) => ({ ...one, url: one.url.replace(/[-.]example$/, "") }));
  return { ...config, socials, details: { ...config.details, photoUrl: PHOTO, logoUrl: LOGO }, banner: { ...config.banner, imageUrl: BANNER } };
}
