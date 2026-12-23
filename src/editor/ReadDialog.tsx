"use client";

import { FileUp } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { nearby } from "@/parts/pictures";
import { NETWORKS } from "@/engine/networks";
import { type Reading, readCard, readSignature, takeOver } from "@/engine/read";
import { renderSignature } from "@/engine/render";
import { FIELDS, type FieldPath, type SignatureConfig } from "@/engine/types";
import { plural, t } from "@/i18n";
import { Dialog } from "@/parts/Dialog";
import { AreaField, Switch } from "@/parts/Fields";
import { SignatureView } from "@/parts/SignatureView";

const FIELD_NAMES: Record<FieldPath, string> = {
  "details.fullName": "Full name",
  "details.pronouns": "Pronouns",
  "details.jobTitle": "Job title",
  "details.department": "Department",
  "details.company": "Company",
  "details.email": "Email",
  "details.phone": "Phone",
  "details.mobile": "Mobile",
  "details.website": "Website",
  "details.address": "Address",
  "details.photoUrl": "Photo",
  "details.logoUrl": "Logo",
  "details.logoLinkUrl": "Where the logo leads",
  "whatsapp.number": "WhatsApp number",
  "whatsapp.message": "WhatsApp message",
  "whatsapp.label": "WhatsApp link text",
  "cta.text": "Button text",
  "cta.url": "Address of the button",
  "meeting.text": "Meeting button text",
  "meeting.url": "Address of the meeting button",
  "banner.imageUrl": "Banner",
  "banner.linkUrl": "Where the banner leads",
  "banner.alt": "Words of the banner",
  "disclaimer.text": "Notice",
};

/** What a file or the clipboard holds, read as a signature. */
export const readAnything = (text: string, name = ""): Reading => (/^\uFEFF?\s*BEGIN:VCARD/i.test(text) || /\.vcf$/i.test(name) ? readCard(text) : readSignature(text));

interface ReadDialogProps {
  /** What was read already, from a file or a paste elsewhere on the page. */
  first: Reading | null;
  config: SignatureConfig;
  language: string;
  onTake: (next: SignatureConfig) => void;
  /** Asks for a file. It comes back through `first`. */
  onPick: () => void;
  onClose: () => void;
}

/** Reads a signature somebody already has. Every piece shows where it would go, and can go elsewhere. */
export function ReadDialog({ first, config, language, onTake, onPick, onClose }: ReadDialogProps) {
  const [reading, setReading] = useState<Reading | null>(first);
  // A file that was picked while this window is open.
  const [before, setBefore] = useState(first);
  if (first !== before) {
    setBefore(first);
    setReading(first);
  }
  const [text, setText] = useState("");
  const [look, setLook] = useState(true);
  const area = useRef<HTMLDivElement>(null);
  const found = Boolean(reading && (reading.pieces.length || reading.socials.length));
  const next = useMemo(() => (reading && found ? takeOver(config, reading.pieces, reading.socials, look ? reading.style : {}) : null), [reading, found, config, look]);
  const styled = Boolean(reading && Object.keys(reading.style).length);

  const place = (id: string, path: FieldPath | "") =>
    setReading(
      (now) =>
        now && {
          ...now,
          // One field holds one text: whatever was there makes room.
          pieces: now.pieces.map((one) => (one.id === id ? { ...one, path } : path && one.path === path ? { ...one, path: "" as const } : one)),
        },
    );

  return (
    <Dialog
      title="Read a signature you already have"
      wide={found}
      onClose={onClose}
      footer={
        next ? (
          <>
            <button type="button" className="btn btn-main" onClick={() => onTake(next)}>
              Use these lines
            </button>
            <button type="button" className="btn" onClick={() => setReading(null)}>
              Read another one
            </button>
          </>
        ) : undefined
      }
    >
      {!reading || !found ? (
        <>
          <p>Mark your signature in an old letter or in the settings of your mail program, copy it, and paste it here. The HTML code works as well.</p>
          {reading && <p role="alert">There is no signature in it. Try to copy it again, from the first line to the last.</p>}
          <div
            ref={area}
            onPaste={(event) => {
              const html = event.clipboardData.getData("text/html");
              const plain = event.clipboardData.getData("text/plain");
              // Copied code comes with HTML of its own, which only says how the code looked.
              const source = /<(table|div|p|a|td|span|br)\b/i.test(plain) ? plain : html || plain;
              if (!source.trim()) return;
              event.preventDefault();
              setText(plain);
              setReading(readAnything(source));
            }}
          >
            <AreaField label="Paste it here" rows={7} value={text} onChange={setText} />
          </div>
          <div className="dialog-row">
            <button type="button" className="btn btn-main" disabled={!text.trim()} title={text.trim() ? undefined : t("Paste something first")} onClick={() => setReading(readAnything(text))}>
              Read it
            </button>
            <button type="button" className="btn" onClick={onPick}>
              <FileUp size={18} strokeWidth={1.9} aria-hidden="true" />
              Open a file
            </button>
          </div>
          <p className="field-hint">Web pages (.html) and contact cards (.vcf) can be opened.</p>
        </>
      ) : (
        <div className="reading">
          <div>
            <p translate="no">{plural(reading.pieces.length + reading.socials.length, "{count} piece was found. Look where it goes.", "{count} pieces were found. Look where they go.")}</p>
            <ul className="pieces">
              {reading.pieces.map((piece) => (
                <li key={piece.id} className={piece.path ? undefined : "pieces-out"}>
                  <p dir="auto" translate="no" data-user-content="">
                    {piece.text}
                  </p>
                  <select value={piece.path} aria-label={t("Where “{text}” goes", { text: piece.text.slice(0, 60) })} onChange={(event) => place(piece.id, event.target.value as FieldPath | "")}>
                    <option value="">Leave it out</option>
                    {(Object.keys(FIELDS) as FieldPath[]).map((path) => (
                      <option key={path} value={path}>
                        {FIELD_NAMES[path]}
                      </option>
                    ))}
                  </select>
                </li>
              ))}
              {reading.socials.map(({ network, url }) => (
                <li key={network}>
                  <p dir="ltr" translate="no" data-user-content="">
                    {url}
                  </p>
                  <span translate="no">{NETWORKS[network].label}</span>
                </li>
              ))}
            </ul>
            {reading.lost > 0 && <p translate="no">{plural(reading.lost, "{count} picture was part of the old letter and has no address of its own. Add it again in the editor.", "{count} pictures were part of the old letter and have no address of their own. Add them again in the editor.")}</p>}
            {styled && <Switch label="Take the colours and the typeface along" value={look} onChange={setLook} />}
          </div>
          <div className="reading-result">
            {next && <SignatureView html={renderSignature(next, { language, screen: true, picture: (_kind, address) => nearby(address) })} label={t("The signature with these lines")} />}
          </div>
        </div>
      )}
    </Dialog>
  );
}
