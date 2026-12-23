"use client";

import { AlignCenter, AlignLeft, AlignRight, Circle, RotateCcw, Square, SquareRoundCorner } from "lucide-react";
import { useId } from "react";
import { FONT_OPTIONS, INKS, layoutOf } from "@/engine/looks";
import { blankConfig, LIMITS } from "@/engine/normal";
import { socialLinks } from "@/engine/render/blocks";
import type { SignatureStyle } from "@/engine/types";
import { startOf } from "@/engine/words";
import { t } from "@/i18n";
import { ColourField, Segments, SelectField, SliderField } from "@/parts/Fields";
import { useLocale } from "@/use-locale";
import { useEditing } from "./editing";

/** Colours that can be read on white and in the dark, and any other. */
function Inks({ value, onChange }: { value: string; onChange: (colour: string) => void }) {
  const name = useId();
  return (
    <fieldset className="inks">
      <legend>Your colour</legend>
      <div>
        {INKS.map((ink) => (
          <label key={ink.value} title={t(ink.name)}>
            <input type="radio" name={name} checked={value === ink.value} aria-label={t(ink.name)} onChange={() => onChange(ink.value)} />
            <span style={{ background: ink.value }} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function LookPanel() {
  const { config, findings, change } = useEditing();
  const language = useLocale();
  const { style } = config;
  const layout = layoutOf(config.templateId);
  const set = (next: Partial<SignatureStyle>, label?: string) => change((now) => ({ ...now, style: { ...now.style, ...next } }), label);
  const fault = (path: string) => findings.find((one) => one.target === path && one.level === "warn")?.text;
  const usual = blankConfig().style;
  const changed = JSON.stringify(style) !== JSON.stringify(usual);
  const networks = socialLinks({ c: config }).length > 0;
  return (
    <>
      <div className="fields">
        <Inks value={style.accentColor} onChange={(accentColor) => set({ accentColor })} />
        <ColourField label="Another colour" path="style.accentColor" value={style.accentColor} problem={fault("style.accentColor")} onChange={(accentColor) => set({ accentColor }, "accentColor")} />
        <div className="fields-two">
          <ColourField label="Text" path="style.textColor" value={style.textColor} problem={fault("style.textColor")} onChange={(textColor) => set({ textColor }, "textColor")} />
          <ColourField label="Quiet text" path="style.mutedColor" value={style.mutedColor} problem={fault("style.mutedColor")} onChange={(mutedColor) => set({ mutedColor }, "mutedColor")} />
        </div>
      </div>
      <h3>Type</h3>
      <div className="fields">
        <SelectField label="Typeface" hint="Only ones that nearly every computer has. Mail programs load no others." value={style.fontFamily} options={FONT_OPTIONS.map((font) => ({ ...font, own: true }))} onChange={(fontFamily) => set({ fontFamily })} />
        <SliderField label="Text size" value={style.fontSize} limits={LIMITS.fontSize} onChange={(fontSize) => set({ fontSize }, "fontSize")} />
        <SliderField label="Size of the name" value={style.nameSize} limits={LIMITS.nameSize} onChange={(nameSize) => set({ nameSize }, "nameSize")} />
        <Segments
          label="Before phone and email"
          value={style.contactLabelStyle}
          options={[
            { value: "letter", label: "Letter" },
            { value: "word", label: "Word" },
            { value: "icon", label: "Icon" },
            { value: "none", label: "Nothing" },
          ]}
          onChange={(contactLabelStyle) => set({ contactLabelStyle })}
        />
        {style.contactLabelStyle === "icon" && <p className="field-hint">The icons are pictures from img.icons8.com. Letters and words need nothing from the web.</p>}
      </div>
      <h3>Networks</h3>
      <div className="fields">
        {networks ? (
          <>
            <SelectField
              label="Shown as"
              value={style.socialIconStyle}
              options={[
                { value: "text", label: "Words" },
                { value: "brand", label: "Icons in their own colours" },
                { value: "accent", label: "Icons in your colour" },
                { value: "mono", label: "Icons in the text colour" },
                { value: "badge", label: "White icons on a disc in your colour" },
              ]}
              onChange={(socialIconStyle) => set({ socialIconStyle })}
            />
            {style.socialIconStyle !== "text" && <SliderField label="Size of the icons" value={style.socialIconSize} limits={LIMITS.socialIconSize} onChange={(socialIconSize) => set({ socialIconSize }, "socialIconSize")} />}
          </>
        ) : (
          <p className="field-hint">You have not added a network yet.</p>
        )}
      </div>
      <h3>Pictures</h3>
      <div className="fields">
        {layout.usesPhoto && (
          <>
            <SliderField label="Size of the photo" path="style.photoSize" value={style.photoSize} limits={LIMITS.photoSize} onChange={(photoSize) => set({ photoSize }, "photoSize")} />
            <Segments
              label="Shape of the photo"
              value={style.photoShape}
              options={[
                { value: "circle", label: "Round", icon: Circle },
                { value: "rounded", label: "Soft", icon: SquareRoundCorner },
                { value: "square", label: "Square", icon: Square },
              ]}
              onChange={(photoShape) => set({ photoShape })}
            />
          </>
        )}
        {layout.usesLogo && <SliderField label="Width of the logo" value={style.logoWidth} limits={LIMITS.logoWidth} onChange={(logoWidth) => set({ logoWidth }, "logoWidth")} />}
        {!layout.usesPhoto && !layout.usesLogo && (
          <p className="field-hint" translate="no">
            {t("The layout {name} shows neither photo nor logo.", { name: t(layout.name) })}
          </p>
        )}
      </div>
      <h3>Room</h3>
      <div className="fields">
        <Segments
          label="Place in the letter"
          value={style.alignment || startOf(config.language || language)}
          options={[
            { value: "left", label: "Left", icon: AlignLeft },
            { value: "center", label: "Middle", icon: AlignCenter },
            { value: "right", label: "Right", icon: AlignRight },
          ]}
          onChange={(alignment) => set({ alignment })}
        />
        <SliderField label="Space between the parts" value={style.spacing} limits={LIMITS.spacing} onChange={(spacing) => set({ spacing }, "spacing")} />
        <button type="button" className="btn btn-small" disabled={!changed} title={changed ? undefined : t("Nothing is changed yet")} onClick={() => set(usual)}>
          <RotateCcw size={18} strokeWidth={1.9} aria-hidden="true" />
          Back to the usual look
        </button>
      </div>
    </>
  );
}
