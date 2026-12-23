"use client";

import { Search, Trash2, TriangleAlert, UserRoundPlus } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { type Person, type Team, TEAM_FIELDS, type Trouble } from "@/engine/team";
import { plural, t } from "@/i18n";
import { TextField } from "@/parts/Fields";
import { useMedia } from "@/parts/hooks";

/** What is wrong with a line of the list, in words. */
const SAYS: Record<Trouble["kind"], string> = {
  name: "There is no name.",
  email: "The email address does not look complete.",
  twice: "Somebody else in the list has the same email address.",
  photo: "The address of the photo is not public. It has to begin with https://.",
  digits: "A number has neither a plus nor a zero at the front. Excel often drops them.",
  language: "This language is not known, so the main version is used.",
};
const NAME_OF = new Map(TEAM_FIELDS.map(({ field, name }) => [field, name]));
/** Addresses and numbers run from left to right in every language. */
const LTR = /email|phone|mobile|website|Url|number|\.url|^social/;

interface PeopleProps {
  team: Team;
  people: readonly Person[];
  faults: readonly Trouble[];
  /** The chosen one. */
  person?: Person;
  /** Their signature, where there is no room beside the list. */
  card?: ReactNode;
  /** Goes up with everybody who is added by hand. */
  fresh: number;
  onChoose: (row: number) => void;
  onWrite: (row: number, column: number, text: string) => void;
  onAdd: () => void;
  onRemove: (person: Person) => void;
}

/** The list of people. The chosen one is open, and every line of theirs can be corrected right there. */
export function People({ team, people, faults, person, card, fresh, onChoose, onWrite, onAdd, onRemove }: PeopleProps) {
  const [wanted, setWanted] = useState("");
  const [only, setOnly] = useState(false);
  const small = useMedia("(max-width: 1040px)");
  /** So many lines are drawn at once, and more on demand. Where the ZIP comes after the list, it stays short. */
  const [more, setMore] = useState(0);
  const most = (small ? 12 : 40) + more;
  const group = useId();
  const open = useRef<HTMLDivElement>(null);
  const picked = useRef(false);
  const wrong = new Map<number, Trouble["kind"][]>();
  for (const { row, kind } of faults) wrong.set(row, [...(wrong.get(row) ?? []), kind]);
  const words = wanted.trim().toLowerCase();
  // With the last fault repaired there is nothing left to look at, so the others come back.
  const narrowed = only && wrong.size > 0;
  const found = people.filter((one) => (!narrowed || wrong.has(one.row) || one.row === person?.row) && (!words || Object.values(one.values).some((value) => value.toLowerCase().includes(words))));
  // Whoever is open is always in sight, also at the end of a long list.
  const shown = found.filter((one, i) => i < most || one.row === person?.row);

  // Whoever has just been opened is seen as a whole, also at the edge of the list.
  useEffect(() => {
    if (picked.current) open.current?.closest("li")?.scrollIntoView({ block: "nearest" });
    picked.current = false;
  }, [person?.row]);

  // Somebody new is at the end of the list, with the name ready to be written over.
  useEffect(() => {
    const name = fresh ? open.current?.querySelector<HTMLInputElement>('[data-path="details.fullName"], [data-path="first"]') : null;
    name?.focus();
    name?.select();
  }, [fresh]);

  return (
    <section className="people" aria-label={t("People")}>
      <div className="people-head">
        <div>
          <h2>People</h2>
          <p translate="no">{plural(people.length, "{count} person", "{count} people")}</p>
        </div>
        <button
          type="button"
          className="btn btn-small"
          onClick={() => {
            setWanted("");
            onAdd();
          }}
        >
          <UserRoundPlus size={18} strokeWidth={1.9} aria-hidden="true" />
          Add a person
        </button>
      </div>
      {(people.length > 8 || wrong.size > 0) && (
        <div className="people-find">
          <label className="people-search">
            <Search size={18} strokeWidth={1.9} aria-hidden="true" />
            <input type="search" data-search-field="" aria-label={t("Find a person")} placeholder={t("Find a person")} value={wanted} onChange={(event) => setWanted(event.target.value)} />
          </label>
          {wrong.size > 0 && (
            <button type="button" className="people-wrong" aria-pressed={narrowed} onClick={() => setOnly(!narrowed)}>
              <TriangleAlert size={18} strokeWidth={1.9} aria-hidden="true" />
              <span translate="no">{plural(wrong.size, "{count} person to look at", "{count} people to look at")}</span>
            </button>
          )}
        </div>
      )}
      <fieldset data-long={people.length > 12 || undefined}>
        <legend className="visually-hidden">Choose a person</legend>
        <ul>
          {shown.map((one) => {
            const here = one.row === person?.row;
            const kinds = wrong.get(one.row) ?? [];
            return (
              <li key={one.row} data-open={here || undefined}>
                <label className="people-line">
                  <input
                    type="radio"
                    name={group}
                    checked={here}
                    onChange={() => {
                      picked.current = true;
                      onChoose(one.row);
                    }}
                  />
                  <span translate="no" data-user-content="" dir="auto">
                    <strong>{one.name || one.values["details.email"] || "…"}</strong>
                    <span>{one.values["details.jobTitle"]}</span>
                  </span>
                  {kinds.length > 0 && <TriangleAlert size={19} strokeWidth={1.9} role="img" aria-label={t("Look at this")} />}
                </label>
                {here && (
                  <div className="people-fields" ref={open}>
                    {kinds.length > 0 && (
                      <ul className="people-says">
                        {kinds.map((kind) => (
                          <li key={kind}>{SAYS[kind]}</li>
                        ))}
                      </ul>
                    )}
                    <div className="fields-two">
                      {team.columns.map((field, column) => field && <TextField key={field} path={field} label={NAME_OF.get(field) ?? field} value={team.rows[one.row][column]} most={2000} ltr={LTR.test(field)} onChange={(text) => onWrite(one.row, column, text)} />)}
                    </div>
                    <button type="button" className="text-button people-remove" onClick={() => onRemove(one)}>
                      <Trash2 size={18} strokeWidth={1.9} aria-hidden="true" />
                      Take out of the list
                    </button>
                    {card}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>
      {found.length === 0 && <p className="people-none">Nobody in the list fits these words.</p>}
      {found.length > shown.length && (
        <button type="button" className="btn btn-small people-more" onClick={() => setMore(more + 200)}>
          <span translate="no">{plural(Math.min(200, found.length - shown.length), "Show {count} more", "Show {count} more")}</span>
        </button>
      )}
    </section>
  );
}
