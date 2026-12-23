"use client";

import Link from "next/link";
import { useId } from "react";
import { INKS, LAYOUTS } from "@/engine/looks";
import { renderSignature, type RenderOptions } from "@/engine/render";
import type { SignatureConfig, TemplateId } from "@/engine/types";
import { t } from "@/i18n";
import { useFit } from "@/parts/hooks";
import { SignatureView } from "@/parts/SignatureView";

/** Eight of the ten. The two that are missing look much like these at first sight and wait in the editor. */
const SHOWN: readonly TemplateId[] = ["classic", "modern", "accent-bar", "executive", "centered", "card", "split", "compact"];

function Stamp({ id, config, options, chosen, name, onChoose }: { id: TemplateId; config: SignatureConfig; options: RenderOptions; chosen: boolean; name: string; onChoose: () => void }) {
  const layout = LAYOUTS.find((one) => one.id === id) ?? LAYOUTS[0];
  const fit = useFit(400);
  const html = renderSignature(config, { ...options, layout: id });
  return (
    <label className="stamp">
      <input type="radio" name={name} checked={chosen} onChange={onChoose} />
      <span className="stamp-picture" ref={fit}>
        <SignatureView html={html} label="" follows />
      </span>
      <span className="stamp-name">{layout.name}</span>
      <svg className="stamp-mark" viewBox="0 0 120 120" width="112" height="112" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
        <circle cx="60" cy="60" r="54" />
        <circle cx="60" cy="60" r="41" />
        <path d="M40 62 L54 75 L82 45" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}

interface SheetProps {
  config: SignatureConfig;
  options: RenderOptions;
  onLayout: (id: TemplateId) => void;
  onInk: (colour: string) => void;
}

/** The layouts as a sheet of stamps. All of them show the lines somebody has just written. */
export function StampSheet({ config, options, onLayout, onInk }: SheetProps) {
  const name = useId();
  return (
    <section className="stamps" id="templates">
      <div className="wrap">
        <div className="intro">
          <h2>Eight layouts, still you</h2>
          <p>Your lines stay where they belong. Choose a layout and an ink, and the letter above follows.</p>
        </div>
        <div className="sheet">
          <div className="stamp-row" role="radiogroup" aria-label={t("Layout")}>
            {SHOWN.map((id) => (
              <Stamp key={id} id={id} config={config} options={options} chosen={config.templateId === id} name={name} onChoose={() => onLayout(id)} />
            ))}
          </div>
          <div className="ink-pad">
            <fieldset>
              <legend>Ink</legend>
              {INKS.map((ink) => (
                <label key={ink.value} title={t(ink.name)}>
                  <input type="radio" name={`${name}-ink`} checked={config.style.accentColor === ink.value} onChange={() => onInk(ink.value)} aria-label={t(ink.name)} />
                  <span style={{ background: ink.value }} />
                </label>
              ))}
            </fieldset>
            <p>Each of them can be read on white and in the dark.</p>
            <Link href="/editor/">All ten layouts are in the editor</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
