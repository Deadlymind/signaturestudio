"use client";

import Link from "next/link";
import { useDeferredValue, useRef, useState } from "react";
import { examine, findingsOf, warningOf } from "@/engine/checks";
import { PROGRAMS } from "@/engine/programs";
import { renderSignature, type RenderOptions } from "@/engine/render";
import { copySignature } from "@/parts/clipboard";
import { pictureFrom } from "@/parts/pictures";
import { useWork } from "@/store/work";
import { Anatomy } from "./Anatomy";
import { Inboxes } from "./Inboxes";
import { Letter, type LetterHandle } from "./Letter";
import { Staff } from "./Staff";
import { StampSheet } from "./StampSheet";
import "./home.css";

/** The front page works on the same signature as the editor, so nothing has to be handed over. */
export function Home() {
  const { work, config, language, change, write } = useWork();
  const [sent, setSent] = useState(0);
  const letter = useRef<LetterHandle>(null);
  const inboxes = useRef<HTMLHeadingElement>(null);
  // Typing comes first. The many previews further down follow a moment later.
  const calm = useDeferredValue(config);
  const options: RenderOptions = { language, screen: true, picture: pictureFrom(calm.local) };
  const send = () => {
    const heading = inboxes.current;
    if (!heading) return;
    letter.current?.send(
      heading,
      () => heading.scrollIntoView({ block: "start" }),
      () => {
        setSent((n) => n + 1);
        heading.focus({ preventScroll: true });
      },
    );
  };
  const copy = () => void copySignature(config, language, undefined, warningOf(findingsOf(examine({ config, sample: work.sample, language }))));
  return (
    <>
      <Letter ref={letter} config={config} language={language} onWrite={write} onSend={send} />
      <Inboxes heading={inboxes} html={renderSignature(calm, options)} name={calm.details.fullName.trim() || calm.details.company.trim()} sent={sent} onCopy={copy} />
      <StampSheet
        config={calm}
        options={options}
        onLayout={(templateId) => change((now) => ({ ...now, templateId }))}
        onInk={(accentColor) => change((now) => ({ ...now, style: { ...now.style, accentColor } }))}
      />
      <Anatomy config={calm} options={options} code={renderSignature(calm, { language })} />
      <Staff config={calm} options={options} />
      <section className="onward" id="faq">
        <div className="wrap">
          <h2>Where it goes from here</h2>
          <ul>
            {PROGRAMS.filter((program) => program.id !== "other").map((program) => (
              <li key={program.id}>
                <Link href={`/guides/#${program.id}`}>{program.name}</Link>
              </li>
            ))}
          </ul>
          <p>
            <Link href="/faq/">Questions people ask before they paste</Link>
          </p>
        </div>
      </section>
    </>
  );
}
