"use client";
// The signatures somebody has saved, and the windows that go with them.
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { renderSignature } from "@/engine/render";
import { shownConfig } from "@/engine/sample";
import { locale, t } from "@/i18n";
import { Dialog } from "@/parts/Dialog";
import { TextField } from "@/parts/Fields";
import { useFit } from "@/parts/hooks";
import { pictureFrom } from "@/parts/pictures";
import { SignatureView } from "@/parts/SignatureView";
import type { Saved } from "@/store/keep";

const MOST_NAME = 80;

export function NameDialog({ first, onSave, onClose }: { first: string; onSave: (name: string) => void; onClose: () => void }) {
  const [name, setName] = useState(first);
  return (
    <Dialog
      title="Save signature"
      onClose={onClose}
      footer={
        <button type="submit" form="name-form" className="btn btn-main">
          Save
        </button>
      }
    >
      <form
        id="name-form"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(name.trim() || t("Untitled signature"));
        }}
      >
        <TextField label="Name" value={name} most={MOST_NAME} onChange={setName} hint="Only you see it. It is saved in this browser." />
      </form>
    </Dialog>
  );
}

function Entry({ entry, open, language, onOpen, onRename, onDelete }: { entry: Saved; open: boolean; language: string; onOpen: () => void; onRename: (name: string) => void; onDelete: () => void }) {
  const [name, setName] = useState<string | null>(null);
  const fit = useFit(520);
  const config = shownConfig(entry.config, entry.sample, language);
  const day = Date.parse(entry.updatedAt) ? new Date(entry.updatedAt).toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }) : "";
  const finish = () => {
    if (name !== null && name.trim() && name.trim() !== entry.name) onRename(name.trim());
    setName(null);
  };
  return (
    <li>
      <button type="button" className="shelf-picture" ref={fit} aria-label={t("Open {name}", { name: entry.name })} onClick={onOpen}>
        <SignatureView html={renderSignature(config, { language, screen: true, picture: pictureFrom(config.local) })} label="" follows />
      </button>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          finish();
        }}
        onBlur={finish}
      >
        <TextField label="Name" value={name ?? entry.name} most={MOST_NAME} onChange={setName} />
        <p className="field-hint">
          <span translate="no">{day && t("Saved on {day}", { day })}</span>
        </p>
      </form>
      <div className="shelf-ways">
        <button type="button" className="btn btn-small" onClick={onOpen}>
          {open ? "Open again" : "Open"}
        </button>
        <button type="button" className="icon-button" aria-label={t("Delete {name}", { name: entry.name })} title={t("Delete")} onClick={onDelete}>
          <Trash2 size={18} strokeWidth={1.9} aria-hidden="true" />
        </button>
      </div>
    </li>
  );
}

interface ShelfProps {
  saved: readonly Saved[];
  activeId: string | null;
  language: string;
  onOpen: (entry: Saved) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (entry: Saved) => void;
  onClose: () => void;
}

export function Shelf({ saved, activeId, language, onOpen, onRename, onDelete, onClose }: ShelfProps) {
  return (
    <Dialog title="Saved signatures" wide={saved.length > 0} onClose={onClose}>
      {saved.length ? (
        <ul className="shelf">
          {saved.map((entry) => (
            <Entry key={entry.id} entry={entry} open={entry.id === activeId} language={language} onOpen={() => onOpen(entry)} onRename={(name) => onRename(entry.id, name)} onDelete={() => onDelete(entry)} />
          ))}
        </ul>
      ) : (
        <p>Nothing is saved yet. The signature you are working on is kept by itself. Save it under a name when you want to begin another one.</p>
      )}
    </Dialog>
  );
}
