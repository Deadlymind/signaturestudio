"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { renderSignature, type RenderOptions } from "@/engine/render";
import type { SignatureConfig } from "@/engine/types";
import { t } from "@/i18n";
import { useShrink } from "@/parts/hooks";
import { pictureFrom } from "@/parts/pictures";
import { SignatureView } from "@/parts/SignatureView";
import { PARTS } from "./anatomy";

interface AnatomyProps {
  config: SignatureConfig;
  options: RenderOptions;
  /** The HTML that would be copied. */
  code: string;
}

/** A signature taken apart. Point at a part, or choose it in the list, to read why it is built that way. */
export function Anatomy({ config, options, code }: AnatomyProps) {
  const [chosen, setChosen] = useState("width");
  const stage = useRef<HTMLDivElement>(null);
  const shrink = useShrink();
  // The layout with every part in it, whatever is chosen above.
  const html = renderSignature(config, { ...options, layout: "classic" });
  // The pictures of the example are never copied, but here somebody wants to see how one is written.
  const real = renderSignature({ ...config, templateId: "classic" }, { language: options.language, picture: pictureFrom(config.local) });
  const part = PARTS.find((one) => one.id === chosen) ?? PARTS[0];

  // A frame is laid around the chosen part, without touching the signature itself.
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const [box, mark] = [stage.current, frame.current];
    if (!box || !mark) return;
    const place = () => {
      const sig = box.querySelector<HTMLElement>(".sig");
      const target = part.marks === "whole" ? sig?.querySelector("table") : sig?.querySelector(part.marks);
      mark.hidden = !target;
      if (!target) return;
      const [outer, inner] = [box.getBoundingClientRect(), target.getBoundingClientRect()];
      const air = 7;
      // The line is the edge of a cell. Its frame goes around the edge, not around the cell.
      const width = part.id === "line" ? 2 : inner.width;
      const left = part.id === "line" && getComputedStyle(target).direction === "rtl" ? inner.right - 2 : inner.left;
      Object.assign(mark.style, { left: `${left - outer.left - air}px`, top: `${inner.top - outer.top - air}px`, width: `${width + 2 * air}px`, height: `${inner.height + 2 * air}px` });
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    box.addEventListener("load", place, true);
    return () => {
      observer.disconnect();
      box.removeEventListener("load", place, true);
    };
  }, [part, html]);

  const point = (event: PointerEvent) => {
    if (!(event.target instanceof Element)) return;
    const { target } = event;
    const hit = PARTS.find((one) => one.marks !== "whole" && one.id !== "line" && target.closest(one.marks));
    if (hit) return setChosen(hit.id);
    const line = target.closest("[data-part=divider]");
    if (line && Math.abs(event.clientX - (getComputedStyle(line).direction === "rtl" ? line.getBoundingClientRect().right : line.getBoundingClientRect().left)) < 14) setChosen("line");
  };

  return (
    <section className="anatomy">
      <div className="wrap anatomy-inner">
        <div className="intro">
          <h2>Built for the strictest reader</h2>
          <p>Mail programs understand far less than browsers. Point at a part to read why it is made the way it is.</p>
        </div>
        <div className="anatomy-stage" ref={stage} onPointerMove={point} onPointerDown={point}>
          <div ref={shrink}>
            <SignatureView html={html} label={t("The signature, taken apart")} follows />
          </div>
          <div ref={frame} className="anatomy-frame" aria-hidden="true" />
        </div>
        <div className="anatomy-parts">
          {PARTS.map((one) => (
            <button key={one.id} type="button" aria-pressed={one.id === chosen} onClick={() => setChosen(one.id)} onFocus={() => setChosen(one.id)}>
              {one.name}
            </button>
          ))}
        </div>
        <div className="anatomy-why" aria-live="polite">
          <h3>{part.name}</h3>
          <p>{part.why}</p>
          <code dir="ltr" translate="no">
            {part.code(real) || part.code(code)}
          </code>
        </div>
      </div>
    </section>
  );
}
