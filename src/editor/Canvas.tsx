"use client";

import { CodeXml, ImageOff, Moon, Smartphone, Sun, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { withoutPictures } from "@/engine/blocked";
import { darken, darkPaper } from "@/engine/dark";
import { renderSignature } from "@/engine/render";
import type { FieldPath, SignatureConfig } from "@/engine/types";
import { locale, t } from "@/i18n";
import { Segments, Switch } from "@/parts/Fields";
import { useMedia } from "@/parts/hooks";
import { pictureFrom } from "@/parts/pictures";
import { SignatureView } from "@/parts/SignatureView";
import { Written } from "@/parts/Written";

export type View = "light" | "dark" | "phone" | "blocked" | "code";
export const VIEWS = [
  { value: "light", label: "On white", icon: Sun },
  { value: "dark", label: "In the dark", icon: Moon },
  { value: "phone", label: "On a phone", icon: Smartphone },
  { value: "blocked", label: "Without pictures", icon: ImageOff },
  { value: "code", label: "HTML", icon: CodeXml },
] as const;

const SIZES = [0.75, 1, 1.25, 1.5, 2];
/** Held open while it is empty, so that there is always a line to begin with. */
const KEEP = ["details.fullName"] as const;

interface CanvasProps {
  config: SignatureConfig;
  language: string;
  /** What is copied, letter by letter. */
  html: string;
  view: View;
  onView: (view: View) => void;
  onWrite: (path: FieldPath, value: string) => void;
  read: (path: FieldPath) => string;
}

/** The letter with the signature under it. Every line of the signature can be written in right here. */
export function Canvas({ config, language, html, view, onView, onWrite, read }: CanvasProps) {
  const [full, setFull] = useState(false);
  const roomy = useMedia("(min-width: 1500px) and (min-height: 1000px)");
  const [chosen, setSize] = useState<number | null>(null);
  const size = chosen ?? (roomy ? 2 : 1);
  const options = useMemo(() => ({ language, keep: KEEP }), [language]);
  const dark = view === "dark";
  const through = useCallback((drawn: string) => (dark ? darken(drawn, full ? "full" : "partial") : drawn), [dark, full]);
  const zoom = SIZES[size];
  return (
    <section className="canvas" aria-label="Preview">
      <div className="canvas-bar">
        <Segments quiet label="Show the letter" value={view} options={VIEWS} onChange={onView} />
        {dark && <Switch label="Turn over every colour, as some programs do" value={full} onChange={setFull} />}
        {view !== "code" && (
          <div className="canvas-zoom">
            <button type="button" className="icon-button" aria-label={t("Smaller")} title={t("Smaller")} disabled={size === 0} onClick={() => setSize(size - 1)}>
              <ZoomOut size={19} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <span translate="no" role="status" aria-label={t("Size of the preview")}>
              {zoom.toLocaleString(locale(), { style: "percent" })}
            </span>
            <button type="button" className="icon-button" aria-label={t("Larger")} title={t("Larger")} disabled={size === SIZES.length - 1} onClick={() => setSize(size + 1)}>
              <ZoomIn size={19} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div className="canvas-room">
        {view === "code" ? (
          <pre className="canvas-code" dir="ltr" translate="no" data-export="" tabIndex={0} aria-label={t("The HTML of the signature")}>
            <code>{html}</code>
          </pre>
        ) : (
          <article className={`message message-${view}`} style={{ zoom, ...(dark && { background: darkPaper }) }}>
            <dl>
              <div>
                <dt>To</dt>
                <dd translate="no">Otis Plume</dd>
              </div>
              <div>
                <dt>Subject</dt>
                <dd>Thursday</dd>
              </div>
            </dl>
            <div className="message-body">
              <p>Hello Otis,</p>
              <p>Thursday is booked. Bring the small scarf, it is windy above the cathedral.</p>
              <p>Kind regards,</p>
              {view === "blocked" ? (
                <SignatureView html={withoutPictures(renderSignature(config, { language, screen: true, picture: pictureFrom(config.local) }))} label={t("Your signature without pictures")} />
              ) : (
                <Written config={config} options={options} label={t("Your signature")} through={through} read={read} onWrite={onWrite} />
              )}
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
