"use client";

import { Send } from "lucide-react";
import Link from "next/link";
import { type Ref, useImperativeHandle, useRef } from "react";
import type { FieldPath, SignatureConfig } from "@/engine/types";
import { t } from "@/i18n";
import { stillness, useShrink } from "@/parts/hooks";
import { Written } from "@/parts/Written";
import { Envelope } from "./Envelope";

/** Lines that stay open while they are empty, so that everybody sees what belongs into a signature. */
const LINES: readonly FieldPath[] = ["details.fullName", "details.jobTitle", "details.company", "details.phone", "details.email", "details.website"];

/** What a pen would write: the first name, or all of a name that has no spaces. */
const penName = (name: string): string => name.trim().split(/\s+/)[0].slice(0, 18);

export interface LetterHandle {
  /** Turns the letter into its envelope and lets it fly to `target`, a place further down on the page. */
  send: (target: HTMLElement, whenDown: () => void, whenThere: () => void) => void;
}

interface LetterProps {
  ref: Ref<LetterHandle>;
  config: SignatureConfig;
  language: string;
  onWrite: (path: FieldPath, value: string) => void;
  onSend: () => void;
}

export function Letter({ ref, config, language, onWrite, onSend }: LetterProps) {
  const letter = useRef<HTMLElement>(null);
  const envelope = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const shrink = useShrink();

  useImperativeHandle(ref, () => ({
    send(target, whenDown, whenThere) {
      const [paper, cover] = [letter.current, envelope.current];
      if (busy.current || !paper || !cover) return;
      if (stillness()) {
        whenDown();
        whenThere();
        return;
      }
      busy.current = true;
      const middle = (one: HTMLElement) => [one.offsetLeft + one.offsetWidth / 2, one.offsetTop + one.offsetHeight / 2];
      const sheet = paper.getBoundingClientRect();
      const [paperX, paperY] = middle(paper);
      const [coverX, coverY] = middle(cover);
      // It turns in the middle of what can be seen of it, which on a phone is not the middle of the letter.
      const seen = (Math.max(0, sheet.top) + Math.min(innerHeight, sheet.bottom)) / 2 - sheet.top - sheet.height / 2;
      const down = target.getBoundingClientRect().top - sheet.top - sheet.height / 2 - seen + 220;
      const depth = "perspective(1600px)";
      const narrow = Math.min(1, cover.offsetWidth / paper.offsetWidth);
      const flat = Math.min(1, (cover.offsetHeight * 1.05) / paper.offsetHeight);
      const at = `translate(${paperX - coverX}px, ${paperY - coverY + seen}px)`;
      const timing = { duration: 1900, easing: "linear" } as const;
      paper.animate(
        [
          { transform: `${depth} translate(0, 0) scale(1, 1) rotateY(0deg)`, easing: "cubic-bezier(.5,0,.9,.6)" },
          { transform: `${depth} translate(0, ${seen}px) scale(${narrow}, ${flat}) rotateY(90deg)`, opacity: 1, offset: 0.2 },
          { transform: `${depth} translate(0, ${seen}px) scale(${narrow}, ${flat}) rotateY(90deg)`, opacity: 0, offset: 0.201 },
          { transform: "none", opacity: 0, offset: 0.999 },
          { transform: "none", opacity: 1 },
        ],
        timing,
      );
      const flight = cover.animate(
        [
          { zIndex: 0 },
          { transform: `${depth} ${at} rotateY(-90deg)`, opacity: 0, offset: 0.199, zIndex: 0 },
          { transform: `${depth} ${at} rotateY(-90deg)`, opacity: 1, offset: 0.2, zIndex: 3, easing: "cubic-bezier(.1,.6,.3,1)" },
          { transform: `${depth} ${at} rotateY(0deg)`, offset: 0.38, zIndex: 3 },
          { transform: `${depth} ${at} rotateY(0deg)`, offset: 0.46, zIndex: 3, easing: "ease-out" },
          { transform: `${depth} ${at} translate(0, 3px) scale(.975)`, offset: 0.49, zIndex: 3, easing: "ease-out" },
          { transform: `${depth} ${at}`, offset: 0.56, zIndex: 3, easing: "cubic-bezier(.6,0,.3,1)" },
          { transform: `${depth} ${at} translate(0, ${down}px) scale(.34) rotate(-9deg)`, opacity: 1, offset: 0.96, zIndex: 3 },
          { transform: `${depth} ${at} translate(0, ${down + 20}px) scale(.3) rotate(-9deg)`, opacity: 0, offset: 0.999, zIndex: 3 },
          { opacity: 0, zIndex: 0 },
        ],
        timing,
      );
      cover.querySelector(".postmark")?.animate(
        [
          { opacity: 0, transform: "scale(1.9) rotate(-16deg)" },
          { opacity: 0, transform: "scale(1.9) rotate(-16deg)", offset: 0.44, easing: "ease-in" },
          { opacity: 1, transform: "scale(1) rotate(-16deg)", offset: 0.488 },
          { opacity: 1, transform: "scale(1) rotate(-16deg)" },
        ],
        timing,
      );
      window.setTimeout(whenDown, timing.duration * 0.55);
      const end = () => {
        busy.current = false;
        whenThere();
      };
      flight.finished.then(end, end);
    },
  }));

  return (
    <section className="desk">
      <div className="wrap desk-inner">
        <article ref={letter} className="letter">
          <dl className="letter-head">
            <div>
              <dt>To</dt>
              <dd>Everyone you write to</dd>
            </div>
            <div>
              <dt>Subject</dt>
              <dd>Your signature</dd>
            </div>
          </dl>
          <div className="letter-body">
            <h1>Every letter ends with you.</h1>
            <p>Your signature goes out with everything you write, so it is worth five quiet minutes. Click a line below and write your own over it.</p>
            <div className="closing">
              <p>Kind regards,</p>
              <p className="pen" translate="no" data-user-content="" aria-hidden="true">
                <span>{penName(config.details.fullName)}</span>
                <svg viewBox="0 0 220 26" width="220" height="26" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                  <path pathLength="1" d="M4 15 C52 3 118 2 168 7 C206 11 222 19 196 21 C160 24 108 15 84 14" />
                </svg>
              </p>
            </div>
            <div ref={shrink}>
              <Written config={config} options={{ language, keep: LINES }} label={t("Your signature")} follows onWrite={onWrite} />
            </div>
          </div>
          <div className="letter-foot">
            <button type="button" className="btn btn-main" onClick={onSend}>
              <Send size={18} strokeWidth={1.9} aria-hidden="true" />
              Send
            </button>
            <Link href="/editor/" className="btn">
              Open in the editor
            </Link>
            <p>Send only plays the journey on this page. No email leaves your browser.</p>
          </div>
        </article>
        <Envelope ref={envelope} config={config} />
      </div>
    </section>
  );
}
