"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { renderSignature, type RenderOptions } from "@/engine/render";
import { peopleOf, signatureFor, teamOf } from "@/engine/team";
import type { SignatureConfig } from "@/engine/types";
import { t } from "@/i18n";
import { useShrink } from "@/parts/hooks";
import { SignatureView } from "@/parts/SignatureView";
import { staffRows } from "./staff";

/** A list of people beside the signature of the one that is chosen. */
export function Staff({ config, options }: { config: SignatureConfig; options: RenderOptions }) {
  const [chosen, setChosen] = useState(1);
  const name = useId();
  const shrink = useShrink();
  const team = teamOf(staffRows());
  const people = peopleOf(team);
  const person = people[chosen] ?? people[0];
  return (
    <section className="staff">
      <div className="wrap staff-inner">
        <div className="staff-list">
          <h2>One design, everybody’s name</h2>
          <p>Drop in a list from Excel and get a signature for each person, as one ZIP. Numbers and photos stay with their owners.</p>
          <fieldset>
            <legend className="visually-hidden">Choose a person</legend>
            {people.map((one, i) => (
              <label key={one.row}>
                <input type="radio" name={name} checked={i === chosen} onChange={() => setChosen(i)} />
                <strong translate="no">{one.name}</strong>
                <span translate="no">{one.values["details.jobTitle"]}</span>
              </label>
            ))}
          </fieldset>
          <Link href="/team/" className="btn btn-main">
            Make signatures for a team
          </Link>
        </div>
        <div className="staff-card">
          <div ref={shrink}>
            <SignatureView html={renderSignature(signatureFor(config, team, person), options)} label={t("The signature of {name}", { name: person.name })} follows />
          </div>
        </div>
      </div>
    </section>
  );
}
