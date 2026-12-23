"use client";

import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { type Hold, heldWithin, kindOf, MOST_ZOOM, squareOf } from "@/engine/cut";
import { darkPaper } from "@/engine/dark";
import { layoutOf } from "@/engine/looks";
import type { PictureKind, SignatureConfig } from "@/engine/types";
import { locale, t } from "@/i18n";
import { fileName, readableSize } from "@/kit";
import { Dialog } from "@/parts/Dialog";
import { Segments, Switch } from "@/parts/Fields";
import { save } from "@/parts/saving";
import { useLocale } from "@/use-locale";
import { lookOver, type Made, prepare, type Seen } from "./prepare";

export const KIND_NAMES: Record<PictureKind, string> = { photo: "Photo", logo: "Logo", banner: "Banner" };

interface PictureDialogProps {
  file: File;
  /** What it is for, when somebody has chosen it for one place. Otherwise its shape decides at first. */
  kind?: PictureKind;
  config: SignatureConfig;
  onUse: (kind: PictureKind, data: string, name: string) => void;
  onClose: () => void;
}

type Opened = { image: HTMLImageElement; address: string; seen: Seen };

/** Cuts a picture to size. The result is shown on white and on dark paper before anybody uses it. */
export function PictureDialog({ file, kind: wanted, config, onUse, onClose }: PictureDialogProps) {
  useLocale();
  const [opened, setOpened] = useState<Opened | "wrong" | null>(null);
  const [kind, setKind] = useState<PictureKind>(wanted ?? "photo");
  const [hold, setHold] = useState<Hold>({ zoom: 1, x: 0.5, y: 0.5 });
  const [trim, setTrim] = useState(true);
  const [ground, setGround] = useState(false);
  const [made, setMade] = useState<Made | "wrong" | null>(null);
  const grip = useRef<{ x: number; y: number; hold: Hold } | null>(null);

  useEffect(() => {
    let here = true;
    const address = URL.createObjectURL(file);
    const image = new Image();
    image.src = address;
    image.decode().then(
      () => {
        if (!here) return;
        const { naturalWidth: width, naturalHeight: height } = image;
        if (!width || !height) return setOpened("wrong");
        const seen = lookOver(image);
        setOpened({ image, address, seen });
        if (!wanted) setKind(kindOf(width, height));
        // Faces are rarely in the middle of an upright picture.
        setHold(heldWithin(width, height, { zoom: 1, x: 0.5, y: height > width ? 0.4 : 0.5 }));
        setGround(seen.lost);
      },
      () => here && setOpened("wrong"),
    );
    return () => {
      here = false;
      URL.revokeObjectURL(address);
    };
  }, [file, wanted]);

  const ready = opened && opened !== "wrong" ? opened : null;
  useEffect(() => {
    if (!ready) return;
    let here = true;
    const later = window.setTimeout(() => {
      prepare(ready.image, ready.seen, { kind, hold, trim, ground }).then(
        (next) => here && setMade(next),
        () => here && setMade("wrong"),
      );
    }, 120);
    return () => {
      here = false;
      clearTimeout(later);
    };
  }, [ready, kind, hold, trim, ground]);

  const done = made && made !== "wrong" ? made : null;
  const ending = done?.file.type === "image/jpeg" ? "jpg" : "png";
  const name = fileName(`${file.name.replace(/\.[^.]+$/, "") || t(KIND_NAMES[kind])}`, ending, "picture");
  const layout = layoutOf(config.templateId);
  const absent = (kind === "photo" && !layout.usesPhoto) || (kind === "logo" && !layout.usesLogo);

  const natural = ready ? ([ready.image.naturalWidth, ready.image.naturalHeight] as const) : ([1, 1] as const);
  const box = squareOf(...natural, hold);
  const move = (next: Hold) => setHold(heldWithin(...natural, next));
  const drag = (event: PointerEvent<HTMLElement>) => {
    const from = grip.current;
    if (!from) return;
    const points = box.width / event.currentTarget.clientWidth;
    move({ ...from.hold, x: from.hold.x - ((event.clientX - from.x) * points) / natural[0], y: from.hold.y - ((event.clientY - from.y) * points) / natural[1] });
  };
  const nudge = (event: KeyboardEvent) => {
    const by = (event.shiftKey ? 0.1 : 0.02) * box.width;
    const [x, y] = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[event.key] ?? [0, 0];
    if (!x && !y) return;
    event.preventDefault();
    move({ ...hold, x: hold.x + x / natural[0], y: hold.y + y / natural[1] });
  };
  const width = { photo: config.style.photoSize, logo: config.style.logoWidth, banner: config.banner.width }[kind];
  const shape = kind === "photo" ? config.style.photoShape : "square";

  return (
    <Dialog
      title="Prepare a picture"
      wide
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-main" disabled={!done} onClick={() => done && onUse(kind, done.data, name)}>
            Use it in the signature
          </button>
          <button type="button" className="btn" disabled={!done} onClick={() => done && save(done.file, name)}>
            Save the picture
          </button>
        </>
      }
    >
      {opened === "wrong" ? (
        <p role="alert">This browser cannot read the picture. PNG, JPG, GIF and WebP work in every browser.</p>
      ) : (
        <div className="picture-room">
          <div className="crop">
            {kind === "photo" ? (
              <>
                <div
                  className={`crop-stage crop-${shape}`}
                  role="group"
                  tabIndex={0}
                  aria-label={t("The part that is shown. Move it with the arrow keys.")}
                  onKeyDown={nudge}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    grip.current = { x: event.clientX, y: event.clientY, hold };
                  }}
                  onPointerMove={drag}
                  onPointerUp={() => {
                    grip.current = null;
                  }}
                  onPointerCancel={() => {
                    grip.current = null;
                  }}
                >
                  {ready && (
                    // eslint-disable-next-line @next/next/no-img-element -- a file from this device
                    <img src={ready.address} alt="" draggable={false} style={{ width: `${(natural[0] / box.width) * 100}%`, left: `${(-box.left / box.width) * 100}%`, top: `${(-box.top / box.height) * 100}%` }} />
                  )}
                </div>
                <label className="crop-zoom">
                  <span>Closer</span>
                  <input type="range" min={1} max={MOST_ZOOM} step={0.01} value={hold.zoom} onChange={(event) => move({ ...hold, zoom: Number(event.target.value) })} />
                </label>
                <p className="field-hint">Drag the picture to choose the part that is shown.</p>
              </>
            ) : (
              <div className="crop-whole">
                {ready && (
                  // eslint-disable-next-line @next/next/no-img-element -- a file from this device
                  <img src={ready.address} alt="" />
                )}
              </div>
            )}
          </div>
          <div className="picture-side">
            <Segments label="Use it as" value={kind} options={(["photo", "logo", "banner"] as const).map((value) => ({ value, label: KIND_NAMES[value] }))} onChange={setKind} />
            {absent && (
              <p className="field-hint" translate="no">
                {t("The layout {name} does not show it. It is kept for the others.", { name: t(layout.name) })}
              </p>
            )}
            {kind !== "photo" && ready?.seen.hasEdges && <Switch label="Cut off the empty edge" value={trim} onChange={setTrim} />}
            {ready?.seen.open && <Switch label="Put white behind it" hint={ready.seen.lost ? "It is dark and see-through, so it would disappear on dark paper." : undefined} value={ground} onChange={setGround} />}
            <div className="picture-papers" aria-hidden="true">
              {["#ffffff", darkPaper].map((paper) => (
                <div key={paper} style={{ background: paper }}>
                  {done && (
                    // eslint-disable-next-line @next/next/no-img-element -- the picture that was just made
                    <img src={done.data} alt="" className={`crop-${shape}`} style={{ width }} />
                  )}
                </div>
              ))}
            </div>
            <p className="field-hint" translate="no" role="status">
              {made === "wrong"
                ? t("The picture could not be made. Try a smaller file.")
                : done
                  ? t("{width} by {height} px, {size}", { width: done.width.toLocaleString(locale()), height: done.height.toLocaleString(locale()), size: readableSize(done.file.size) })
                  : t("One moment")}
            </p>
            <p className="field-hint">Mail programs fetch pictures from the web. Save this one, put it on your website and enter its address. Until then only you can see it.</p>
          </div>
        </div>
      )}
    </Dialog>
  );
}
