"use client";

import { ClipboardCopy, FileDown, Moon, Sun } from "lucide-react";
import { useMemo } from "react";
import { examine, findingsOf, iconsIn, strangers, warningOf } from "@/engine/checks";
import { darkPaper } from "@/engine/dark";
import { filesFor } from "@/engine/parcel";
import { programOf } from "@/engine/programs";
import { renderSignature } from "@/engine/render";
import { fileStems, fromDesign, type Person, signatureFor, type Team } from "@/engine/team";
import type { FieldPath, SignatureConfig } from "@/engine/types";
import { t } from "@/i18n";
import { copySignature } from "@/parts/clipboard";
import { Segments } from "@/parts/Fields";
import { PHONE_ROOM, useNatural, useOverflow } from "@/parts/measure";
import { pictureFrom } from "@/parts/pictures";
import { save } from "@/parts/saving";
import { SignatureView } from "@/parts/SignatureView";
import { useProgram } from "@/store/work";

export type Paper = "light" | "dark";
const PAPERS = [
  { value: "light", label: "On white", icon: Sun },
  { value: "dark", label: "In the dark", icon: Moon },
] as const;

interface CardProps {
  design: SignatureConfig;
  /** What still belongs to the example in the design. */
  sample: readonly FieldPath[];
  team: Team;
  /** The list of the example is open: there is nothing to say about the example in it. */
  example: boolean;
  person: Person;
  language: string;
  paper: Paper;
  onPaper: (paper: Paper) => void;
}

/** The signature of one person, on white and on dark paper, and what somebody should know about it. */
export function Card({ design, sample, team, example, person, language, paper, onPaper }: CardProps) {
  const programId = useProgram();
  const own = useMemo(() => signatureFor(design, team, person), [design, team, person]);
  const html = useMemo(() => renderSignature(own, { language, screen: true, picture: pictureFrom(own.local) }), [own, language]);
  const natural = useNatural([own.details.photoUrl, own.details.logoUrl, own.banner.enabled ? own.banner.imageUrl : "", ...iconsIn(html)]);
  const [probe, tooWide] = useOverflow();
  const findings = useMemo(
    () => findingsOf(examine({ config: own, sample: fromDesign(team, sample), language, natural, tooWide })).filter((one) => one.level !== "note"),
    [own, team, sample, language, natural, tooWide],
  );
  // What the design has left from the example is the same for everybody. It is said beside the ZIP.
  const foreign = strangers(findings);
  const personal = findings.filter((one) => !foreign.includes(one));
  const name = person.name || t("Somebody without a name");
  return (
    <section className="card" aria-label={t("The signature of {name}", { name })}>
      <div className="card-head">
        <h3 dir="auto" translate="no" data-user-content="">
          {name}
        </h3>
        <Segments quiet icons label="Paper" value={paper} options={PAPERS} onChange={onPaper} />
      </div>
      <div className="card-paper" style={paper === "dark" ? { colorScheme: "dark", background: darkPaper } : { colorScheme: "light", background: "#fff" }}>
        <SignatureView html={html} label={t("The signature of {name}", { name })} follows />
      </div>
      {personal.length > 0 && (
        <ul className="trouble" translate="no">
          {personal.map((one) => (
            <li key={one.id} className={`trouble-${one.level}`}>
              {one.text}
            </li>
          ))}
        </ul>
      )}
      <div className="card-ways">
        <button type="button" className="btn btn-small" onClick={() => void copySignature(own, language, programOf(programId), warningOf(example ? personal : findings))}>
          <ClipboardCopy size={18} strokeWidth={1.9} aria-hidden="true" />
          Copy signature
        </button>
        <button
          type="button"
          className="btn btn-small"
          onClick={() => {
            const [stem] = fileStems([person.name], t("Signature"));
            const [page] = filesFor(own, language, person.name, stem, { html: false, outlook: false, text: false });
            save(new Blob([page.data as string], { type: "text/html" }), page.name, { next: [] });
          }}
        >
          <FileDown size={18} strokeWidth={1.9} aria-hidden="true" />
          Save the page to send
        </button>
      </div>
      <div className="probe" ref={probe} style={{ width: PHONE_ROOM }} aria-hidden="true" inert>
        <SignatureView html={html} />
      </div>
    </section>
  );
}
