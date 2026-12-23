"use client";

import { CircleCheck, CircleX, Info, TriangleAlert, WandSparkles, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { type Check, type CheckId, type Finding, findingsOf, fixAll, type Level } from "@/engine/checks";
import { plural, t } from "@/i18n";

const ICONS = { good: CircleCheck, note: Info, warn: TriangleAlert, stop: CircleX } as const;
const HEARD: Record<Level, string> = { good: "In order", note: "Good to know", warn: "Look at this", stop: "This will not arrive" };

/** What each check does, for people who want to know what its answer is worth. */
const ABOUT: Record<CheckId, string> = {
  details: "Looks for what still belongs to the example.",
  links: "Checks the form of every link. Whether the page behind it exists can only be seen by opening it.",
  pictures: "Loads every picture from its address and compares its width with the one it is shown in.",
  alt: "Looks for the words that stand in for a picture when a program holds it back.",
  contrast: "Measured on white and on dark paper, and the lowest value counts. The web guidelines ask for 4.5 to 1.",
  size: "Counts all of the HTML, as Gmail does. More than 10,000 characters do not fit into its settings.",
  length: "Counts the lines without the notice, and measures the width on a narrow phone.",
};

interface ChecksProps {
  checks: readonly Check[];
  onFix: (findings: readonly Finding[]) => void;
  onGo: (finding: Finding) => void;
}

/** The bar at the bottom: seven answers, and for each of them the reasons and the way out. */
export function Checks({ checks, onFix, onGo }: ChecksProps) {
  const [open, setOpen] = useState<CheckId | null>(null);
  const id = useId();
  const shown = checks.find((one) => one.id === open);
  const clear = fixAll(findingsOf(checks));

  // Messages stand above the bar, however high it is at the moment: see editor.css.
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const section = bar.current;
    if (!section) return;
    const { style } = document.body;
    const sizes = new ResizeObserver(() => style.setProperty("--checks", `${section.offsetHeight}px`));
    sizes.observe(section);
    return () => {
      sizes.disconnect();
      style.removeProperty("--checks");
    };
  }, []);

  return (
    <section ref={bar} className="checks" aria-label="Checks">
      {shown && (
        <div className="checks-more" id={id}>
          <div className="checks-head">
            <h2 translate="no">{shown.name}</h2>
            <p>{ABOUT[shown.id]}</p>
            <button type="button" className="icon-button" aria-label="Close" onClick={() => setOpen(null)}>
              <X size={19} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </div>
          {shown.findings.length > 0 && (
            <ul>
              {shown.findings.map((finding) => {
                const Icon = ICONS[finding.level];
                return (
                  <li key={finding.id}>
                    <Icon size={20} strokeWidth={1.9} className={`level-${finding.level}`} aria-label={t(HEARD[finding.level])} role="img" />
                    <p translate="no">{finding.text}</p>
                    <span className="checks-ways">
                      {finding.fix && (
                        <button type="button" className="btn btn-small btn-main" translate="no" onClick={() => onFix([finding])}>
                          {finding.fix.label}
                        </button>
                      )}
                      {finding.target && (
                        <button type="button" className="btn btn-small" onClick={() => onGo(finding)}>
                          Show me where
                        </button>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
      <div className="checks-row">
        <ul>
          {checks.map((check) => {
            const Icon = ICONS[check.level];
            return (
              <li key={check.id}>
                <button type="button" aria-expanded={check.id === open} aria-controls={check.id === open ? id : undefined} onClick={() => setOpen(check.id === open ? null : check.id)}>
                  <Icon size={20} strokeWidth={1.9} className={`level-${check.level}`} aria-label={t(HEARD[check.level])} role="img" />
                  <span translate="no">
                    <strong>{check.name}</strong>
                    <span>{check.value}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {clear.length > 1 && (
          <button type="button" className="btn btn-main btn-small" onClick={() => onFix(clear)}>
            <WandSparkles size={18} strokeWidth={1.9} aria-hidden="true" />
            <span translate="no">{plural(clear.length, "Fix {count} thing", "Fix {count} things")}</span>
          </button>
        )}
      </div>
    </section>
  );
}
