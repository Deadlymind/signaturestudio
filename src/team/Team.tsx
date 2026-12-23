"use client";

import { ChevronDown, ClipboardPaste, FileDown, FileUp, FolderArchive, ListX, PencilLine, Redo2, Table2, Undo2, UserRoundPlus, UsersRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { examine, findingsOf, GMAIL_LIMIT, strangers } from "@/engine/checks";
import { type Extras, filesFor, type Listed, overview } from "@/engine/parcel";
import { renderSignature } from "@/engine/render";
import { shownConfig } from "@/engine/sample";
import { readTable } from "@/engine/sheet";
import { commaOf, csvFile, parseTable } from "@/engine/table";
import { emptyTeam, fileStems, fromDesign, MOST_PEOPLE, normalizeTeam, type Person, peopleOf, signatureFor, type Team as List, TEAM_FIELDS, type TeamField, teamOf, troubles, withCell, withNewColumn, withoutRow, withPerson } from "@/engine/team";
import { makeZip, type ZipFile } from "@/engine/zip";
import { staffRows } from "@/home/staff";
import { locale, plural, t } from "@/i18n";
import { fileName, isWriting, toast, useCommands, useDraft, useHistory, useIntake } from "@/kit";
import { SelectField, Switch } from "@/parts/Fields";
import { useMedia } from "@/parts/hooks";
import { Menu, MenuItem } from "@/parts/Menu";
import { save } from "@/parts/saving";
import { type KeptTeam, noExtras, normalizeKeptTeam, noTeam, type TeamWork } from "@/store/team";
import { DRAFTS, useSaved, useWork } from "@/store/work";
import { Card, type Paper } from "./Card";
import { Columns } from "./Columns";
import { PasteDialog } from "./PasteDialog";
import { People } from "./People";
import "./team.css";

/** No list of people is larger than this. */
const MOST_BYTES = 20_000_000;
/** The columns of a new list, and of the table to fill in. */
const FIRST_COLUMNS: readonly TeamField[] = ["details.fullName", "details.jobTitle", "details.email", "details.phone"];
const TABLE_COLUMNS: readonly TeamField[] = [...FIRST_COLUMNS, "details.mobile", "details.department", "details.photoUrl", "social.linkedin"];

/** The fields under the names this app gives them in its present language. */
const named = () => TEAM_FIELDS.map(({ field, name }) => ({ field, name: t(name) }));
const columnsNamed = (fields: readonly TeamField[]) => {
  const names = named();
  return fields.flatMap((field) => names.find((one) => one.field === field) ?? []);
};
/** Says a few times in a second how far the work has come, and lets the page draw it. */
const reporter = (say: (done: number) => void) => {
  let since = performance.now();
  return async (done: number) => {
    if (performance.now() - since < 60) return;
    say(done);
    await new Promise((drawn) => setTimeout(drawn));
    since = performance.now();
  };
};

const EXTRAS: readonly { key: keyof Extras; label: string; hint?: string }[] = [
  { key: "html", label: "The HTML alone, too" },
  { key: "outlook", label: "Files for classic Outlook, too", hint: "To put them into the Signatures folder of each computer." },
  { key: "text", label: "Plain text, too" },
];

export function Team() {
  const { config, work, language } = useWork();
  const saved = useSaved();
  const doc = useHistory<TeamWork>(noTeam);
  const { value: list, set, reset } = doc;
  const { team } = list;
  const [extras, setExtras] = useState(noExtras);
  const kept = useMemo<KeptTeam>(() => ({ ...list, extras }), [list, extras]);
  const [begun, setBegun] = useState(false);
  if (!begun && team) setBegun(true);
  const draft = useDraft<KeptTeam>(DRAFTS.team, begun ? kept : null, (stored) => {
    const { extras: more, ...rest } = normalizeKeptTeam(stored);
    reset(rest);
    setExtras(more);
  });
  const [chosen, setChosen] = useState(-1);
  /** Counts the people added by hand, so that the list knows when to offer the name for writing. */
  const [fresh, setFresh] = useState(0);
  const [pasting, setPasting] = useState(false);
  const [paper, setPaper] = useState<Paper>("light");
  /** How many signatures are finished while the ZIP is being made. */
  const [made, setMade] = useState<number | null>(null);
  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  const narrow = useMedia("(max-width: 1040px)");

  const entry = saved.find((one) => one.id === list.design);
  const design = entry ? shownConfig(entry.config, entry.sample, language) : config;
  const sample = entry ? entry.sample : work.sample;
  const people = team ? peopleOf(team, chosen) : [];
  const faults = team ? troubles(team, people) : [];
  const person = people.find((one) => one.row === chosen) ?? people[0];
  const wrong = new Set(faults.map((one) => one.row)).size;
  const isExample = team !== null && JSON.stringify(team.rows) === JSON.stringify(staffRows());
  /** What the design has left from the example goes into every signature. */
  const foreign = team && person && !isExample ? strangers(findingsOf(examine({ config: signatureFor(design, team, person), sample: fromDesign(team, sample), language }))) : [];

  /* -------------------------------------------------------------- lists */

  const undo = { label: t("Undo"), onClick: doc.undo };
  const takeRows = (rows: readonly string[][], title: string) => {
    const next = normalizeTeam(teamOf(rows, title, named()));
    const count = next ? peopleOf(next).length : 0;
    if (!next || !count) return void toast.error(t("There is nobody in this list"), { description: t("It needs a row for each person, with the names of the columns above them.") });
    set((now) => ({ ...now, team: next }));
    setChosen(-1);
    setFresh(0);
    setPasting(false);
    const more = rows.length > MOST_PEOPLE + 1;
    toast.success(plural(count, "Opened {count} person", "Opened {count} people"), {
      description: more ? t("A list holds {most} people. Open the others as a second list.", { most: MOST_PEOPLE.toLocaleString(locale()) }) : undefined,
      action: undo,
    });
  };
  const open = async (file: File) => {
    const failed = t("The file could not be opened");
    if (file.size > MOST_BYTES) return void toast.error(failed, { description: t("It is too large to be a list of people.") });
    try {
      const rows = await readTable(new Uint8Array(await file.arrayBuffer()));
      if (rows === "old") toast.error(failed, { description: t("This is the format of Excel before 2007. Save it there as .xlsx or CSV and open it again.") });
      else if (rows === "other") toast.error(failed, { description: t("There is no table in it. Excel (.xlsx) and CSV files can be opened.") });
      else takeRows(rows, file.name.replace(/\.[^.]*$/, ""));
    } catch {
      toast.error(failed);
    }
  };
  const intake = useIntake({
    accept: ".xlsx,.csv,.tsv,.txt,.xls,text/csv,text/tab-separated-values,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel",
    dropText: t("Drop a list of people"),
    onFiles: ([file]) => void open(file),
  });

  // Rows copied in a spreadsheet can be pasted anywhere on the page.
  const take = useRef(takeRows);
  useEffect(() => {
    take.current = takeRows;
  });
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if (isWriting(event.target) || document.querySelector("dialog:modal")) return;
      const rows = parseTable(event.clipboardData?.getData("text/plain") ?? "");
      if (rows.length < 2 || rows[0].length < 2) return;
      event.preventDefault();
      take.current(rows, "");
    };
    // Before anybody else: a spreadsheet also hands over a picture of the cells.
    window.addEventListener("paste", paste, true);
    return () => window.removeEventListener("paste", paste, true);
  }, []);

  const change = (next: List | ((now: List) => List), label?: string) => set((now) => (now.team ? { ...now, team: typeof next === "function" ? next(now.team) : next } : now), label);
  const add = () => {
    const [name] = columnsNamed(["details.fullName"]);
    set((now) => {
      const next = withPerson(now.team ?? emptyTeam("", columnsNamed(FIRST_COLUMNS)), t("New person"), name.name);
      return { ...now, team: next };
    });
    setChosen(team ? team.rows.length : 1);
    setFresh((count) => count + 1);
  };
  const remove = ({ row, name }: Person) => {
    change((now) => withoutRow(now, row));
    toast(name ? t("Took {name} out of the list", { name }) : t("Took a person without a name out of the list"), { action: undo });
  };
  const putAway = () => {
    set((now) => ({ ...now, team: null }));
    toast(t("Put the list away"), { action: undo });
  };
  const saveRows = (rows: readonly (readonly string[])[], name: string) => save(new Blob([csvFile(rows, commaOf(locale()))], { type: "text/csv" }), fileName(name, "csv", "list"), { next: [] });
  const saveTable = () => {
    const columns = columnsNamed(TABLE_COLUMNS);
    const [wren] = staffRows().slice(1);
    saveRows([columns.map((one) => one.name), columns.map((_, i) => wren[i] ?? "")], t("List of people"));
  };

  /* ---------------------------------------------------------------- ZIP */

  const saveZip = async () => {
    const everybody = team ? peopleOf(team) : [];
    if (made !== null || !everybody.length || !team) return;
    setMade(0);
    const [all, ...stems] = fileStems([t("All signatures"), ...everybody.map((one) => one.name)], t("Signature"));
    const files: ZipFile[] = [];
    const listed: Listed[] = [];
    const long: string[] = [];
    const report = reporter(setMade);
    for (const [i, one] of everybody.entries()) {
      const own = signatureFor(design, team, one);
      const html = renderSignature(own, { language });
      files.push(...filesFor(own, language, one.name, stems[i], extras));
      listed.push({ name: one.name, stem: stems[i], html });
      if (html.length > GMAIL_LIMIT) long.push(one.name || stems[i]);
      await report(i + 1);
      if (!here.current) return;
    }
    const title = team.title || t("Signatures");
    const zip = makeZip([{ name: `${all}.html`, data: overview(listed, title) }, ...files]);
    setMade(null);
    save(new Blob([zip], { type: "application/zip" }), fileName(team.title ? t("Signatures {title}", { title: team.title }) : t("Signatures"), "zip", "signatures"), { quiet: true });
    const count = plural(everybody.length, "Saved {count} signature", "Saved {count} signatures");
    if (long.length) {
      toast.warning(count, {
        id: "saved",
        description: plural(long.length, "{count} of them is longer than Gmail accepts: {names}. Choose a lighter layout.", "{count} of them are longer than Gmail accepts: {names}. Choose a lighter layout.", { names: long.slice(0, 3).join(", ") + (long.length > 3 ? " …" : "") }),
        duration: 20_000,
      });
    } else if (foreign.length) toast.warning(count, { id: "saved", description: foreign.map((one) => one.text).join(" "), duration: 20_000 });
    else toast.success(count, { id: "saved", description: t("Send everybody the page with their name. There they copy their signature and find the steps for their mail program."), duration: 15_000 });
  };

  useCommands([
    { id: "save", title: t("Save the ZIP"), group: t("Team"), keys: "mod+s", when: people.length > 0, run: () => void saveZip() },
    { id: "open", title: t("Open a list"), group: t("Team"), keys: "mod+o", also: t("Drop a list of people"), run: intake.pick },
    { id: "undo", title: t("Undo"), group: t("Edit"), keys: "mod+z", when: doc.canUndo, run: doc.undo },
    { id: "redo", title: t("Redo"), group: t("Edit"), keys: ["mod+shift+z", "mod+y"], when: doc.canRedo, run: doc.redo },
    { id: "paste", title: t("Paste rows from a spreadsheet"), group: t("Team"), run: () => setPasting(true) },
    { id: "add", title: t("Add a person"), group: t("Team"), run: add },
    { id: "table", title: t("Save an empty table to fill in"), group: t("Team"), run: saveTable },
  ]);

  const paste = pasting && <PasteDialog onUse={(text) => takeRows(parseTable(text), "")} onClose={() => setPasting(false)} />;

  if (!team) {
    return (
      <>
        <div className="team-start">
          <div className="envelope">
            <div className="envelope-paper">
              <h2>Open your list</h2>
              <p>An Excel file (.xlsx) or CSV with one row for each person. Names of columns such as “Name”, “Job title” or “Phone” are found by themselves.</p>
              <div className="team-ways">
                <button type="button" className="btn btn-main" onClick={intake.pick}>
                  <FileUp size={20} strokeWidth={1.9} aria-hidden="true" />
                  Open a list
                </button>
                <button type="button" className="btn" onClick={() => setPasting(true)}>
                  <ClipboardPaste size={19} strokeWidth={1.9} aria-hidden="true" />
                  Paste rows
                </button>
              </div>
            </div>
          </div>
          <ul className="team-other">
            <li>
              <button type="button" onClick={() => takeRows(staffRows(), t("Example list"))}>
                <UsersRound size={22} strokeWidth={1.8} aria-hidden="true" />
                <span>
                  <strong>Try it with an example</strong>
                  <span>Four people of a company that does not exist.</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" onClick={saveTable}>
                <Table2 size={22} strokeWidth={1.8} aria-hidden="true" />
                <span>
                  <strong>Get a table to fill in</strong>
                  <span>A CSV file with the right columns, for Excel or any other spreadsheet.</span>
                </span>
              </button>
            </li>
            <li>
              <button type="button" onClick={add}>
                <PencilLine size={22} strokeWidth={1.8} aria-hidden="true" />
                <span>
                  <strong>Write the names here</strong>
                  <span>For a small team without a list.</span>
                </span>
              </button>
            </li>
          </ul>
        </div>
        {intake.field}
        {paste}
      </>
    );
  }

  const title = team.title || t("Your list");
  const card = person && <Card design={design} sample={sample} team={team} example={isExample} person={person} language={language} paper={paper} onPaper={setPaper} />;
  const openName = config.details.fullName.trim() || config.details.company.trim() || t("Untitled signature");
  const free = TEAM_FIELDS.filter((one) => !team.columns.includes(one.field));

  return (
    <>
      <div className="team-bar">
        <Menu
          className="toolbar-name"
          button={
            <>
              <span className="toolbar-title" dir="auto" translate="no" data-user-content="">
                {title}
              </span>
              <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
            </>
          }
        >
          <MenuItem icon={FileUp} onSelect={intake.pick}>
            Open another list
          </MenuItem>
          <MenuItem icon={ClipboardPaste} onSelect={() => setPasting(true)}>
            Paste rows
          </MenuItem>
          <MenuItem icon={UserRoundPlus} onSelect={add}>
            Add a person
          </MenuItem>
          <hr />
          <MenuItem icon={FileDown} onSelect={() => saveRows(team.rows, title)}>
            Save the list as CSV
          </MenuItem>
          <MenuItem icon={ListX} onSelect={putAway}>
            Put the list away
          </MenuItem>
        </Menu>
        <p className="toolbar-state" role="status">
          {draft.refused ? "This browser keeps nothing" : draft.pending ? "Saving" : "Kept in this browser"}
        </p>
        <span className="toolbar-steps">
          <button type="button" className="icon-button" aria-label={t("Undo")} title={doc.canUndo ? t("Undo") : t("Nothing to undo")} disabled={!doc.canUndo} onClick={doc.undo}>
            <Undo2 size={20} strokeWidth={1.9} aria-hidden="true" />
          </button>
          <button type="button" className="icon-button" aria-label={t("Redo")} title={doc.canRedo ? t("Redo") : t("Nothing to redo")} disabled={!doc.canRedo} onClick={doc.redo}>
            <Redo2 size={20} strokeWidth={1.9} aria-hidden="true" />
          </button>
        </span>
        <button type="button" className="btn btn-small team-open" onClick={intake.pick}>
          <FileUp size={18} strokeWidth={1.9} aria-hidden="true" />
          Open another list
        </button>
      </div>
      <div className="team-room">
        <div className="team-list">
          {isExample && <p className="team-note">This is an example. Open your own list when you have seen enough.</p>}
          <Columns team={team} design={design} onChange={change} free={free} onAdd={(field) => change((now) => withNewColumn(now, field, columnsNamed([field])[0].name))} />
          <People
            team={team}
            people={people}
            faults={faults}
            person={person}
            card={narrow ? card : undefined}
            fresh={fresh}
            onChoose={setChosen}
            onWrite={(row, column, text) => change((now) => withCell(now, row, column, text), `cell:${row}:${column}`)}
            onAdd={add}
            onRemove={remove}
          />
        </div>
        <div className="team-side">
          {!narrow && card}
          <div className="envelope">
            <div className="envelope-paper">
              <h2 translate="no">{plural(people.length, "{count} signature in one ZIP", "{count} signatures in one ZIP")}</h2>
              <p>Everybody gets a page with their name on it. It shows the signature, copies it and explains where it goes.</p>
              <SelectField
                label="The design for everybody"
                value={entry ? entry.id : "open"}
                options={[{ value: "open", label: t("Open in the editor: {name}", { name: openName }), own: true }, ...saved.map((one) => ({ value: one.id, label: one.name, own: true }))]}
                onChange={(id) => set((now) => ({ ...now, design: id === "open" ? "" : id }))}
                aside={
                  !entry && (
                    <Link href="/editor/" className="team-edit">
                      Change it
                    </Link>
                  )
                }
              />
              {foreign.length > 0 && (
                <ul className="trouble" translate="no">
                  {foreign.map((one) => (
                    <li key={one.id} className={`trouble-${one.level}`}>
                      {one.text}
                    </li>
                  ))}
                </ul>
              )}
              <div className="team-extras">
                {EXTRAS.map(({ key, label, hint }) => (
                  <Switch key={key} label={label} hint={extras[key] ? hint : undefined} value={extras[key]} onChange={(on) => setExtras((now) => ({ ...now, [key]: on }))} />
                ))}
              </div>
              <button type="button" className="btn btn-main team-save" disabled={!people.length} aria-busy={made !== null} onClick={() => void saveZip()}>
                <FolderArchive size={20} strokeWidth={1.9} aria-hidden="true" />
                {made === null ? "Save the ZIP" : <span translate="no">{t("{done} of {all}", { done: made.toLocaleString(locale()), all: people.length.toLocaleString(locale()) })}</span>}
              </button>
              {wrong > 0 && (
                <p className="team-wrong" translate="no">
                  {plural(wrong, "{count} person in the list needs a look first.", "{count} people in the list need a look first.")}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
      {intake.field}
      {paste}
    </>
  );
}
