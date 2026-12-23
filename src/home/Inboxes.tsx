"use client";

import { Archive, ChevronLeft, Copy, Reply } from "lucide-react";
import Link from "next/link";
import type { ReactNode, Ref } from "react";
import { contrastOn, darken, darkPaper, pairsOf, type Stage } from "@/engine/dark";
import { locale, t } from "@/i18n";
import { useFit, useShrink } from "@/parts/hooks";
import { PHONE, useOverflow } from "@/parts/measure";
import { SignatureView } from "@/parts/SignatureView";

/** The least contrast of the text, rounded down so that it is never better than it is. */
const leastOn = (html: string, stage: Stage): string => (Math.floor(Math.min(21, ...pairsOf(html).map((pair) => contrastOn(pair, stage))) * 10) / 10).toLocaleString(locale(), { minimumFractionDigits: 1 });

function Message({ from, time, children }: { from: string; time: string; children: ReactNode }) {
  return (
    <>
      <div className="mail-from">
        <span className="mail-face" translate="no" data-user-content="">
          {from.trim().slice(0, 1) || "?"}
        </span>
        <p>
          <strong translate="no" data-user-content="">
            {from}
          </strong>
          <span>{time}</span>
        </p>
      </div>
      <div className="mail-text">
        <p>Hello Otis,</p>
        <p>Thursday is booked. Bring the small scarf, it is windy above the cathedral.</p>
        <p>Kind regards,</p>
      </div>
      {children}
    </>
  );
}

const OTHERS = [
  { from: "Otis Plume", subject: "Night flights, once more" },
  { from: "Lost Letters", subject: "We found one of yours" },
  { from: "The seed fund", subject: "Minutes of Tuesday" },
  { from: "Magda Coo", subject: "Who took the good perch?" },
];

interface InboxesProps {
  heading: Ref<HTMLHeadingElement>;
  /** The signature as the previews draw it. */
  html: string;
  name: string;
  /** Counts the letters sent on this page. */
  sent: number;
  onCopy: () => void;
}

/** Where the letter arrives: three simulated inboxes, all drawn from the same HTML. */
export function Inboxes({ heading, html, name, sent, onCopy }: InboxesProps) {
  // Whether it fits a narrow phone can only be measured on the page.
  const [measure, over] = useOverflow();
  // The drawn phone and its frame.
  const fit = useFit(PHONE + 2 * 8);
  const shrink = useShrink();
  const time = sent ? t("just now") : t("9:41");
  const view = (drawn: string) => <SignatureView html={drawn} label={t("The signature of {name}", { name })} />;
  return (
    <section className="inboxes" id="features" data-sent={sent || undefined}>
      <div className="wrap">
        <div className="intro">
          <h2 ref={heading} tabIndex={-1}>
            Three inboxes, one signature
          </h2>
          <p>These are simulations, drawn from the same tables that the copy button gives you. Real programs differ in small things, so send yourself the first letter.</p>
        </div>
        <div className="inbox-grid">
          <figure className="inbox inbox-light">
            <div className="mail">
              <ol className="mail-list">
                <li key={sent} className="mail-new">
                  <strong translate="no" data-user-content="">
                    {name}
                  </strong>
                  <span>Your signature</span>
                </li>
                {OTHERS.map((one) => (
                  <li key={one.from}>
                    <strong>{one.from}</strong>
                    <span>{one.subject}</span>
                  </li>
                ))}
              </ol>
              <div className="mail-page">
                <Message from={name} time={time}>
                  <div ref={shrink}>{view(html)}</div>
                </Message>
              </div>
            </div>
            <figcaption>
              <h3>On white</h3>
              <p translate="no">{t("Colours as you chose them. The palest text stands out with {ratio} to 1, where 4.5 is the least for easy reading.", { ratio: leastOn(html, "light") })}</p>
            </figcaption>
          </figure>
          <figure className="inbox inbox-dark">
            <div className="mail" style={{ background: darkPaper }}>
              <div className="mail-page">
                <Message from={name} time={time}>
                  <div ref={shrink}>{view(darken(html, "partial"))}</div>
                </Message>
              </div>
            </div>
            <figcaption>
              <h3>In the dark</h3>
              <p translate="no">{t("Many programs turn paper dark and dark words light by themselves. After that it is {ratio} to 1 here.", { ratio: leastOn(html, "partial") })}</p>
            </figcaption>
          </figure>
          <figure className="inbox inbox-phone" ref={fit}>
            <div className="mail">
              <div className="mail-bar" aria-hidden="true">
                <ChevronLeft size={20} />
                <Archive size={18} />
                <Reply size={18} />
              </div>
              <div className="mail-page" ref={measure}>
                <Message from={name} time={time}>
                  {view(html)}
                </Message>
              </div>
            </div>
            <figcaption>
              <h3>On a narrow phone</h3>
              <p translate="no">
                {over > 0
                  ? t("{width} px wide, and this layout is {count} px too wide for it. Modern, Minimal and Compact fit.", { width: PHONE, count: over })
                  : t("{width} px wide. Every line of this layout has room, and the numbers can be tapped.", { width: PHONE })}
              </p>
            </figcaption>
          </figure>
        </div>
        <div className="after">
          <Link href="/editor/" className="btn btn-main">
            Open in the editor
          </Link>
          <button type="button" className="btn" onClick={onCopy}>
            <Copy size={18} strokeWidth={1.9} aria-hidden="true" />
            Copy signature
          </button>
        </div>
        <p className="visually-hidden" role="status">
          {sent ? t("The letter has arrived in three simulated inboxes.") : ""}
        </p>
      </div>
    </section>
  );
}
