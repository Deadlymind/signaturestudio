"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { languages } from "@/app/language";
import { signatureLanguages } from "@/engine/words";
import type { SignatureConfig } from "@/engine/types";
import { t } from "@/i18n";
import { Dialog } from "@/parts/Dialog";
import { SelectField } from "@/parts/Fields";

export const languageName = (code: string): string => (languages as Record<string, string>)[code] ?? code;

interface LanguagesDialogProps {
  config: SignatureConfig;
  /** The language of the app. */
  language: string;
  change: (next: (config: SignatureConfig) => SignatureConfig) => void;
  onShow: (tongue: string) => void;
  onClose: () => void;
}

/** The main language of a signature, and further versions for letters in other languages. */
export function LanguagesDialog({ config, language, change, onShow, onClose }: LanguagesDialogProps) {
  const main = config.language || language;
  const free = signatureLanguages.filter((code) => code !== main && !config.variants.some((one) => one.language === code));
  const [next, setNext] = useState("");
  const chosen = free.includes(next) ? next : free[0];
  return (
    <Dialog title="Languages of this signature" onClose={onClose}>
      <SelectField
        label="Main language"
        hint="It sets words such as “Phone” and the direction of the lines."
        value={config.language}
        options={[{ value: "", label: t("Like this app: {language}", { language: languageName(language) }), own: true }, ...signatureLanguages.map((code) => ({ value: code, label: languageName(code), own: true }))]}
        onChange={(code) =>
          change((now) => ({
            ...now,
            language: code,
            // What was a further version cannot be one of itself.
            variants: now.variants.filter((one) => one.language !== (code || language)),
          }))
        }
      />
      <div className="tongues">
        <h3>Further versions</h3>
        <p className="field-hint">For letters in another language. Name, title, company, address and texts can differ. Numbers, pictures and the look stay the same.</p>
        {config.variants.length > 0 && (
          <ul>
            {config.variants.map((one) => (
              <li key={one.language}>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    onShow(one.language);
                    onClose();
                  }}
                >
                  <span translate="no">{t("Write in: {language}", { language: languageName(one.language) })}</span>
                </button>
                <button type="button" className="icon-button" aria-label={t("Remove {language}", { language: languageName(one.language) })} title={t("Remove")} onClick={() => change((now) => ({ ...now, variants: now.variants.filter((other) => other.language !== one.language) }))}>
                  <Trash2 size={18} strokeWidth={1.9} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {chosen && (
          <div className="tongues-add">
            <SelectField label="Another language" value={chosen} options={free.map((code) => ({ value: code, label: languageName(code), own: true }))} onChange={setNext} />
            <button
              type="button"
              className="btn btn-small"
              onClick={() => {
                change((now) => (now.variants.some((one) => one.language === chosen) ? now : { ...now, variants: [...now.variants, { language: chosen, texts: {} }] }));
                onShow(chosen);
                onClose();
              }}
            >
              <Plus size={18} strokeWidth={2} aria-hidden="true" />
              Add this version
            </button>
          </div>
        )}
      </div>
    </Dialog>
  );
}
