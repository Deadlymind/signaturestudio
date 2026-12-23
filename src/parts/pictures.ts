import { HOME, isOurs, safeImage } from "@/engine/links";
import type { LocalPictures, PictureKind } from "@/engine/types";

/** The pictures of the example are part of this site, wherever it runs. */
export const nearby = (address: string): string => (address.startsWith(`${HOME}/`) ? address.slice(HOME.length) : address);

/**
 * Where previews take their pictures from. One that is only on this device is shown as long as there is no public
 * address. The pictures of the example are shown here and nowhere else.
 */
export const pictureFrom =
  (local?: LocalPictures) =>
  (kind: PictureKind, address: string): string =>
    isOurs(address) ? nearby(address.trim()) : safeImage(address) || local?.[kind] || "";
