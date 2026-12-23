"use client";

import { BookOpenText, ChevronDown, ClipboardCopy, FileDown, FilePlus2, FileUp, Languages, Link2, PanelsTopLeft, Palette, Redo2, Save as SaveIcon, SaveAll, ScanText, Undo2, UserRound, X } from "lucide-react";
import { type KeyboardEvent, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { examine, type Finding, findingsOf, iconsIn, surprises, type Target, warningOf } from "@/engine/checks";
import { inLanguage, readIn, variantOf } from "@/engine/fields";
import { LAYOUTS } from "@/engine/looks";
import { htmlFile, letterFile, outlookFolder } from "@/engine/out";
import { programOf } from "@/engine/programs";
import type { Reading } from "@/engine/read";
import { renderPlainText, renderSignature } from "@/engine/render";
import { exampleLike, freshConfig, sampleFieldsOf } from "@/engine/sample";
import { fileStems } from "@/engine/team";
import type { FieldPath, PictureKind, SignatureConfig } from "@/engine/types";
import { makeZip } from "@/engine/zip";
import { t } from "@/i18n";
import { copy, fileName, toast, useCommands, useIntake } from "@/kit";
import { copySignature, filled } from "@/parts/clipboard";
import { PHONE_ROOM, useNatural, useOverflow } from "@/parts/measure";
import { Menu, MenuItem } from "@/parts/Menu";
import { pictureFrom } from "@/parts/pictures";
import { save } from "@/parts/saving";
import { SignatureView } from "@/parts/SignatureView";
import { isFresh, putBack, readSettings, type Saved, settingsFile, written } from "@/store/keep";
import { changeSaved, chooseProgram, newId, useProgram, useSaved, useWork } from "@/store/work";
import { Canvas, type View } from "./Canvas";
import { Checks } from "./Checks";
import { type Editing, EditingContext, type Tab, tabOf } from "./editing";
import { ExtrasPanel } from "./ExtrasPanel";
import { languageName, LanguagesDialog } from "./LanguagesDialog";
import { LinksPanel } from "./LinksPanel";
import { LookPanel } from "./LookPanel";
import { Out, type Ways } from "./Out";
import { PersonPanel } from "./PersonPanel";
import { PictureDialog } from "./PictureDialog";
import { readAnything, ReadDialog } from "./ReadDialog";
import { NameDialog, Shelf } from "./Shelf";
import { Strip } from "./Strip";
import "./editor.css";

const TABS = [
  { id: "person", label: "Person", icon: UserRound, Panel: PersonPanel },
  { id: "links", label: "Links", icon: Link2, Panel: LinksPanel },
  { id: "extras", label: "Extras", icon: PanelsTopLeft, Panel: ExtrasPanel },
  { id: "look", label: "Look", icon: Palette, Panel: LookPanel },
] as const;

type Open = { kind: "read"; first: Reading | null } | { kind: "picture"; file: File; wanted?: PictureKind } | { kind: "name" } | { kind: "shelf" } | { kind: "languages" } | null;

const ADDRESS: Record<PictureKind, FieldPath> = { photo: "details.photoUrl", logo: "details.logoUrl", banner: "banner.imageUrl" };
/** More than this is no signature and no contact card. */
const MOST_TEXT = 5_000_000;

const packed = (address: string): Blob => {
  const [head, data = ""] = address.split(",");
  return new Blob([Uint8Array.from(atob(data), (one) => one.charCodeAt(0))], { type: /^data:([^;]+)/.exec(head)?.[1] });
};

export function Editor() {
  const { doc, draft, work, config, language, change, write } = useWork();
  const saved = useSaved();
  const programId = useProgram();
  const [tab, setTab] = useState<Tab>("person");
  const [sheet, setSheet] = useState(false);
  const [view, setView] = useState<View>("light");
  const [wantedTongue, setTongue] = useState("");
  const [open, setOpen] = useState<Open>(null);
  const [goal, setGoal] = useState<{ target: Target } | null>(null);
  const picking = useRef<PictureKind | undefined>(undefined);
  const panel = useRef<HTMLDivElement>(null);
  const middle = useRef<HTMLDivElement>(null);

  // A version that was removed, or is not there any more after undo, gives way to the main one.
  const tongue = variantOf(config, wantedTongue) ? wantedTongue : "";
  const shown = useMemo(() => (tongue ? inLanguage(config, tongue) : config), [config, tongue]);
  const calm = useDeferredValue(shown);
  const html = useMemo(() => renderSignature(calm, { language }), [calm, language]);
  const natural = useNatural([shown.details.photoUrl, shown.details.logoUrl, shown.banner.imageUrl, ...iconsIn(html)]);
  const [probe, tooWide] = useOverflow();
  const checks = useMemo(() => examine({ config: calm, sample: work.sample, language, natural, tooWide }), [calm, work.sample, language, natural, tooWide]);
  const findings = useMemo(() => findingsOf(checks), [checks]);
  const options = useMemo(() => ({ language, screen: true, picture: pictureFrom(calm.local) }), [language, calm.local]);
  const worn = useMemo(() => (html ? calm : exampleLike(calm, language)), [html, calm, language]);

  const entry = saved.find((one) => one.id === work.activeId);
  const person = shown.details.fullName.trim() || shown.details.company.trim();
  const name = entry?.name || person || t("Untitled signature");
  const unsaved = !entry || JSON.stringify(entry.config) !== JSON.stringify(work.config);
  const trouble = surprises(findings);

  const writeHere = useCallback((path: FieldPath, value: string) => write(path, value, tongue), [write, tongue]);
  const read = useCallback((path: FieldPath) => readIn(config, tongue, path), [config, tongue]);

  /* ------------------------------------------------------------- out */

  const ready = () => filled(renderSignature(shown, { language }));
  const ways: Ways = {
    copy: () => void copySignature(shown, language, programOf(programId), warningOf(findings)),
    copyHtml: () => ready() && void copy(renderSignature(shown, { language }), t("Copied the HTML")),
    copyPlain: () => ready() && void copy(renderPlainText(shown, { language }), t("Copied the plain text")),
    html: () => ready() && save(new Blob([htmlFile(shown, language, name)], { type: "text/html" }), fileName(name, "html", "signature")),
    letter: () => {
      if (!ready()) return;
      const text = letterFile(shown, language, { subject: t("How my signature looks"), text: t("This is a letter to myself, to see my signature where it will be read."), date: new Date() });
      save(new Blob([text], { type: "message/rfc822" }), fileName(t("Letter from {name}", { name }), "eml", "letter"));
    },
    outlook: () => {
      if (!ready()) return;
      const [stem] = fileStems([name], t("Signature"));
      save(new Blob([makeZip(outlookFolder(shown, language, stem))], { type: "application/zip" }), fileName(t("{name} for Outlook", { name }), "zip", "signature"), { quiet: true });
      toast.success(t("Saved the files for Outlook"), { id: "saved", description: t("Unpack them into the folder {folder}. After that the signature is in the list of Outlook.", { folder: "%APPDATA%\\Microsoft\\Signatures" }), duration: 20_000 });
    },
    settings: () => save(new Blob([JSON.stringify(settingsFile(work.config, name, new Date()), null, 2)], { type: "application/json" }), fileName(name, "json", "signature"), { next: [] }),
  };

  /* ------------------------------------------------- saved signatures */

  const full = () => toast.error(t("This browser has no room left"), { description: t("Delete a saved signature, or save a settings file instead.") });
  const saveAs = (title: string) => {
    const next: Saved = { id: newId(), name: title, updatedAt: new Date().toISOString(), config: work.config, sample: work.sample };
    if (!changeSaved((list) => [next, ...list])) return full();
    doc.amend((now) => ({ ...now, activeId: next.id }));
    setOpen(null);
    toast.success(t("Saved “{name}”", { name: title }));
  };
  const saveNow = () => {
    if (!entry) return setOpen({ kind: "name" });
    if (!unsaved) return void toast(t("“{name}” is saved already", { name: entry.name }));
    const swap = (next: Saved) => changeSaved((list) => list.map((one) => (one.id === next.id ? next : one)));
    if (!swap({ ...entry, config: work.config, sample: work.sample, updatedAt: new Date().toISOString() })) return full();
    toast.success(t("Saved “{name}”", { name: entry.name }), { action: { label: t("Undo"), onClick: () => swap(entry) } });
  };
  const begin = () => {
    doc.set({ config: freshConfig(work.config), activeId: null, sample: [] });
    setTab("person");
    setGoal({ target: "details.fullName" });
    toast(t("Started a new signature"), { action: { label: t("Undo"), onClick: doc.undo } });
  };
  const take = (one: Saved) => {
    setOpen(null);
    doc.set({ config: one.config, activeId: one.id, sample: one.sample });
    toast(t("Opened “{name}”", { name: one.name }), { action: { label: t("Undo"), onClick: doc.undo } });
  };
  const remove = (one: Saved) => {
    const at = saved.indexOf(one);
    if (!changeSaved((list) => list.filter((other) => other.id !== one.id))) return full();
    const active = work.activeId === one.id;
    if (active) doc.amend((now) => ({ ...now, activeId: null }));
    toast(t("Deleted “{name}”", { name: one.name }), {
      action: {
        label: t("Undo"),
        onClick: () => {
          changeSaved((list) => putBack(list, one, at));
          if (active) doc.amend((now) => ({ ...now, activeId: one.id }));
        },
      },
    });
  };

  /* -------------------------------------------------------- files in */

  const settingsIn = (text: string) => {
    const found = readSettings(text);
    if (typeof found === "string") {
      const reason = { json: "This file is not valid JSON.", none: "This file does not contain a signature configuration.", other: "This file does not contain a SignatureStudio configuration." }[found];
      return void toast.error(t("The file could not be opened"), { description: t(reason) });
    }
    setOpen(null);
    doc.set({ config: found.config, activeId: null, sample: sampleFieldsOf(found.config) });
    toast.success(t("Opened “{name}”", { name: found.name || t("Untitled signature") }), { action: { label: t("Undo"), onClick: doc.undo } });
  };
  const intake = useIntake({
    accept: ".png,.jpg,.jpeg,.gif,.webp,.avif,.bmp,.svg,.html,.htm,.vcf,.json,image/*,text/html,text/vcard,application/json",
    dropText: t("Drop a picture, an old signature or a settings file"),
    onFiles: ([file], how) => {
      const wanted = how === "picked" ? picking.current : undefined;
      picking.current = undefined;
      if (/^image\//.test(file.type) || /\.(png|jpe?g|gif|webp|avif|bmp|svg)$/i.test(file.name)) return setOpen({ kind: "picture", file, wanted });
      if (file.size > MOST_TEXT) return void toast.error(t("The file could not be opened"), { description: t("It is too large to be a signature.") });
      file.text().then(
        (text) => (/\.json$/i.test(file.name) || file.type === "application/json" ? settingsIn(text) : setOpen({ kind: "read", first: readAnything(text, file.name) })),
        () => toast.error(t("The file could not be opened")),
      );
    },
  });
  const pickFile = (kind?: PictureKind) => {
    picking.current = kind;
    intake.pick();
  };

  // A signature pasted anywhere outside of a field is read as well.
  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      const { target } = event;
      if (event.defaultPrevented || document.querySelector("dialog:modal") || (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea")))) return;
      const source = event.clipboardData?.getData("text/html") ?? "";
      if (!source) return;
      const first = readAnything(source);
      if (first.pieces.length + first.socials.length < 2) return;
      event.preventDefault();
      setOpen({ kind: "read", first });
    };
    // Before the way in for files: Word and Outlook also hand over a picture of what was copied.
    window.addEventListener("paste", paste, true);
    return () => window.removeEventListener("paste", paste, true);
  }, []);

  /* -------------------------------------------------- links to a layout */

  const linked = useRef(false);
  useEffect(() => {
    if (!draft.ready || linked.current) return;
    linked.current = true;
    const address = new URL(location.href);
    const layout = LAYOUTS.find((one) => one.id === address.searchParams.get("template"));
    if (!address.searchParams.has("template")) return;
    address.searchParams.delete("template");
    history.replaceState(history.state, "", address);
    if (layout) change((now) => (now.templateId === layout.id ? now : { ...now, templateId: layout.id }));
  }, [draft.ready, change]);

  /* ---------------------------------------------- from a check to a field */

  useEffect(() => {
    if (!goal) return;
    const [group] = goal.target.split(".");
    const field = panel.current?.querySelector<HTMLElement>(`[data-path="${goal.target}"]`) ?? panel.current?.querySelector<HTMLElement>(`[data-path="${group}"]`);
    field?.focus();
    field?.closest(".field, .switch, .networks")?.scrollIntoView({ block: "center" });
  }, [goal]);
  const go = ({ target }: Finding) => {
    if (!target) return;
    setTab(tabOf(target));
    setSheet(true);
    setGoal({ target });
  };

  const fix = (list: readonly Finding[]) => change((now) => list.reduce((next, one) => one.fix?.apply(next) ?? next, now));

  useCommands([
    { id: "copy", title: t("Copy signature"), group: t("Signature"), keys: "mod+enter", run: ways.copy },
    { id: "save", title: t("Save"), group: t("Signature"), keys: "mod+s", run: saveNow },
    { id: "open", title: t("Open a file"), group: t("Signature"), keys: "mod+o", also: t("Drop a picture, an old signature or a settings file"), run: () => pickFile() },
    { id: "undo", title: t("Undo"), group: t("Edit"), keys: "mod+z", when: doc.canUndo, run: doc.undo },
    { id: "redo", title: t("Redo"), group: t("Edit"), keys: ["mod+shift+z", "mod+y"], when: doc.canRedo, run: doc.redo },
    { id: "new", title: t("New signature"), group: t("Signature"), run: begin },
    { id: "shelf", title: t("Saved signatures"), group: t("Signature"), run: () => setOpen({ kind: "shelf" }) },
    { id: "read", title: t("Read a signature you already have"), group: t("Signature"), run: () => setOpen({ kind: "read", first: null }) },
    { id: "languages", title: t("Languages of this signature"), group: t("Signature"), run: () => setOpen({ kind: "languages" }) },
    { id: "html", title: t("Download HTML"), group: t("Signature"), run: ways.html },
    { id: "letter", title: t("A letter to yourself"), group: t("Signature"), run: ways.letter },
    { id: "settings", title: t("Settings file"), group: t("Signature"), run: ways.settings },
    ...LAYOUTS.map((layout) => ({ id: `layout-${layout.id}`, title: t("Layout: {name}", { name: t(layout.name) }), group: t("Layouts"), run: () => change((now) => ({ ...now, templateId: layout.id })) })),
  ]);

  const editing: Editing = {
    config: shown,
    main: config,
    tongue,
    findings,
    write: writeHere,
    change,
    pickPicture: pickFile,
    savePicture: (kind) => {
      const file = packed(work.config.local[kind]);
      save(file, fileName(`${name} ${kind}`, file.type === "image/jpeg" ? "jpg" : "png", kind), { next: ["imagepress"] });
    },
  };

  const usePicture = (kind: PictureKind, data: string) => {
    setOpen(null);
    doc.set((now) => {
      const next: SignatureConfig = { ...now.config, local: { ...now.config.local, [kind]: data }, banner: { ...now.config.banner, enabled: now.config.banner.enabled || kind === "banner" } };
      const cleared = kind === "banner" ? { ...next, banner: { ...next.banner, imageUrl: "" } } : { ...next, details: { ...next.details, [kind === "photo" ? "photoUrl" : "logoUrl"]: "" } };
      return written(now, cleared, ADDRESS[kind]);
    });
    toast.success(t("The picture is in your signature"), { description: t("Only you can see it so far. Put it on your website and enter its address."), duration: 9000 });
  };

  // On a phone the form is a sheet, and the signature stays in sight above it.
  useEffect(() => {
    if (sheet && panel.current && getComputedStyle(panel.current).position === "fixed") middle.current?.scrollIntoView({ block: "start" });
  }, [sheet]);
  const chooseTab = (id: Tab) => {
    // On a phone the same button also puts the sheet away.
    setSheet(id !== tab || !sheet);
    setTab(id);
  };
  const walkTabs = (event: KeyboardEvent<HTMLElement>) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const turned = document.documentElement.dir === "rtl" ? -by : by;
    const next = TABS[(TABS.findIndex((one) => one.id === tab) + turned + TABS.length) % TABS.length];
    setTab(next.id);
    event.currentTarget.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)?.focus();
  };
  const { Panel } = TABS.find((one) => one.id === tab) ?? TABS[0];
  const state = draft.refused ? "This browser keeps nothing" : isFresh(work) ? "This is the example" : draft.pending || !draft.savedAt ? "Saving" : "Kept in this browser";

  return (
    <EditingContext value={editing}>
      <div className="editor" data-sheet={sheet || undefined}>
        <h1 className="visually-hidden">Signature editor</h1>
        <div className="toolbar">
          <Menu
            className="toolbar-name"
            button={
              <>
                <span className="toolbar-title" dir="auto" translate="no" data-user-content="">
                  {name}
                </span>
                <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
              </>
            }
          >
            <MenuItem icon={SaveIcon} onSelect={saveNow}>
              Save
            </MenuItem>
            <MenuItem icon={SaveAll} onSelect={() => setOpen({ kind: "name" })}>
              Save under a name
            </MenuItem>
            <MenuItem icon={FilePlus2} onSelect={begin}>
              New signature
            </MenuItem>
            <MenuItem icon={BookOpenText} onSelect={() => setOpen({ kind: "shelf" })}>
              Saved signatures
            </MenuItem>
            <hr />
            <MenuItem icon={FileUp} onSelect={() => pickFile()}>
              Open a file
            </MenuItem>
            <MenuItem icon={FileDown} onSelect={ways.settings}>
              Save a settings file
            </MenuItem>
          </Menu>
          <p className="toolbar-state" role="status">
            {state}
          </p>
          <span className="toolbar-steps">
            <button type="button" className="icon-button" aria-label={t("Undo")} title={doc.canUndo ? t("Undo") : t("Nothing to undo")} disabled={!doc.canUndo} onClick={doc.undo}>
              <Undo2 size={20} strokeWidth={1.9} aria-hidden="true" />
            </button>
            <button type="button" className="icon-button" aria-label={t("Redo")} title={doc.canRedo ? t("Redo") : t("Nothing to redo")} disabled={!doc.canRedo} onClick={doc.redo}>
              <Redo2 size={20} strokeWidth={1.9} aria-hidden="true" />
            </button>
          </span>
          <span className="toolbar-end">
            {config.variants.length > 0 && (
              <span className="toolbar-tongues" role="group" aria-label={t("Language of the letter")}>
                {["", ...config.variants.map((one) => one.language)].map((code) => (
                  <button key={code} type="button" aria-pressed={code === tongue} translate="no" onClick={() => setTongue(code)}>
                    {languageName(code || config.language || language)}
                  </button>
                ))}
              </span>
            )}
            <button type="button" className="btn btn-small toolbar-button" onClick={() => setOpen({ kind: "languages" })}>
              <Languages size={18} strokeWidth={1.9} aria-hidden="true" />
              <span>Languages</span>
            </button>
            <button type="button" className="btn btn-small toolbar-button" onClick={() => setOpen({ kind: "read", first: null })}>
              <ScanText size={18} strokeWidth={1.9} aria-hidden="true" />
              <span>Read an old signature</span>
            </button>
            <button type="button" className="btn btn-main btn-small toolbar-copy" onClick={ways.copy}>
              <ClipboardCopy size={18} strokeWidth={1.9} aria-hidden="true" />
              Copy signature
            </button>
          </span>
        </div>

        <div className="bench">
          <section className="panel" aria-label="Your lines">
            <div className="panel-bar">
              <div className="panel-tabs" role="tablist" aria-label={t("Parts of the signature")} onKeyDown={walkTabs}>
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button key={id} id={`tab-${id}`} type="button" role="tab" data-tab={id} aria-selected={id === tab} aria-controls="panel-body" tabIndex={id === tab ? 0 : -1} onClick={() => chooseTab(id)}>
                    <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn-main panel-copy" onClick={ways.copy}>
                <ClipboardCopy size={19} strokeWidth={1.9} aria-hidden="true" />
                Copy
              </button>
            </div>
            <div className="panel-body" id="panel-body" role="tabpanel" aria-labelledby={`tab-${tab}`} ref={panel}>
              <button type="button" className="icon-button panel-close" aria-label="Close" onClick={() => setSheet(false)}>
                <X size={21} strokeWidth={1.9} aria-hidden="true" />
              </button>
              {tongue && (
                <p className="panel-tongue" translate="no">
                  {t("You are writing the version in this language: {language}. An empty line takes the text of the main version.", { language: languageName(tongue) })}
                </p>
              )}
              <Panel key={tab} />
            </div>
          </section>

          <div className="middle" ref={middle}>
            <Canvas config={shown} language={language} html={html} view={view} onView={setView} onWrite={writeHere} read={read} />
            <Strip config={worn} options={options} onLayout={(templateId) => change((now) => ({ ...now, templateId }))} />
          </div>

          <Out programId={programId} onProgram={chooseProgram} ways={ways} trouble={trouble} />
        </div>
        <Checks checks={checks} onFix={fix} onGo={go} />

        {/* Drawn once more where nobody sees it, in the width a small phone has. */}
        <div className="probe" ref={probe} style={{ width: PHONE_ROOM }} aria-hidden="true" inert>
          <SignatureView html={renderSignature(calm, options)} />
        </div>
      </div>

      {intake.field}
      {open?.kind === "read" && (
        <ReadDialog
          first={open.first}
          config={work.config}
          language={language}
          onPick={() => pickFile()}
          onTake={(next) => {
            setOpen(null);
            doc.set({ config: next, activeId: null, sample: sampleFieldsOf(next) });
            toast.success(t("Your old lines are in the new signature"), { action: { label: t("Undo"), onClick: doc.undo } });
          }}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === "picture" && <PictureDialog key={open.file.name + open.file.lastModified} file={open.file} kind={open.wanted} config={shown} onUse={usePicture} onClose={() => setOpen(null)} />}
      {open?.kind === "name" && <NameDialog first={entry ? t("{name} copy", { name: entry.name }) : person} onSave={saveAs} onClose={() => setOpen(null)} />}
      {open?.kind === "shelf" && (
        <Shelf
          saved={saved}
          activeId={work.activeId}
          language={language}
          onOpen={take}
          onRename={(id, title) => {
            if (!changeSaved((list) => list.map((one) => (one.id === id ? { ...one, name: title } : one)))) full();
          }}
          onDelete={remove}
          onClose={() => setOpen(null)}
        />
      )}
      {open?.kind === "languages" && <LanguagesDialog config={config} language={language} change={change} onShow={setTongue} onClose={() => setOpen(null)} />}
    </EditingContext>
  );
}

