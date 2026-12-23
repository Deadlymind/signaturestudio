"use client";

import type { Program } from "@/engine/programs";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import "./parts.css";

/** A full stop after a key could begin the next line. An invisible joiner keeps it with the key. */
const held = (part: string, index: number) => (index ? part.replace(/^(?=[\u00a0\u202f]?[\p{Pe}\p{Pf}\p{Po}])/u, "\u2060") : part);

/** A sentence with the names of buttons in it. It is translated as a whole, so that they can move within it. */
export function StepLine({ text, labels = {} }: { text: string; labels?: Readonly<Record<string, string>> }) {
  useLocale();
  return (
    <span translate="no">
      {t(text)
        .split(/(\{\w+\})/)
        .map((part, index) => {
          if (!/^\{\w+\}$/.test(part)) return held(part, index);
          const slot = part.slice(1, -1);
          if (slot === "paste" || slot === "macPaste") {
            return (
              <bdi key={index} dir="ltr">
                <kbd>{slot === "paste" ? "Ctrl" : "⌘"}</kbd>+<kbd>V</kbd>
              </bdi>
            );
          }
          return Object.hasOwn(labels, slot) ? <strong key={index}>{t(labels[slot])}</strong> : part;
        })}
    </span>
  );
}

/** How a signature gets into one mail program, step by step. */
export function Steps({ program }: { program: Program }) {
  return (
    <>
      <ol className="steps">
        {program.steps.map((step) => (
          <li key={step.text}>
            <StepLine {...step} />
          </li>
        ))}
      </ol>
      {program.notes.map((note) => (
        <p key={note} className="steps-note">
          {note}
        </p>
      ))}
    </>
  );
}
