"use client";

import { ClipboardCopy, CodeXml, Download, FileJson, FolderArchive, Mail, TextQuote } from "lucide-react";
import Link from "next/link";
import type { Finding } from "@/engine/checks";
import { PROGRAMS, type ProgramId, programOf } from "@/engine/programs";
import { Keys } from "@/kit";
import { SelectField } from "@/parts/Fields";
import { Steps } from "@/parts/StepLine";

export interface Ways {
  copy: () => void;
  copyHtml: () => void;
  copyPlain: () => void;
  html: () => void;
  letter: () => void;
  outlook: () => void;
  settings: () => void;
}

interface OutProps {
  programId: ProgramId;
  onProgram: (id: ProgramId) => void;
  ways: Ways;
  /** What somebody should know before it goes out. */
  trouble: readonly Finding[];
}

export function Out({ programId, onProgram, ways, trouble }: OutProps) {
  const program = programOf(programId);
  return (
    <aside className="out" aria-label="Copy and download">
      <div className="envelope">
        <div className="envelope-paper">
          <SelectField label="Copy for" value={programId} options={PROGRAMS.map((one) => ({ value: one.id, label: one.name }))} onChange={onProgram} />
          <button type="button" className="btn btn-main out-copy" onClick={ways.copy}>
            <ClipboardCopy size={20} strokeWidth={1.9} aria-hidden="true" />
            {program.way === "code" ? "Copy the code" : "Copy signature"}
          </button>
          {trouble.length > 0 && (
            <ul className="trouble">
              {trouble.map((one) => (
                <li key={one.id} className={`trouble-${one.level}`} translate="no">
                  {one.text}
                </li>
              ))}
            </ul>
          )}
          <p className="out-keys">
            <Keys combination="mod+enter" />
          </p>
        </div>
      </div>
      <div className="out-steps">
        <h2>Then paste it</h2>
        <Steps program={program} />
        {program.id === "classic" && (
          <button type="button" className="btn btn-small" onClick={ways.outlook}>
            <FolderArchive size={18} strokeWidth={1.9} aria-hidden="true" />
            Files for the Signatures folder
          </button>
        )}
        <p>
          <Link href={`/guides/#${program.id}`}>All programs in the guide</Link>
        </p>
      </div>
      <div className="out-ways">
        <h2>Other ways out</h2>
        <ul>
          {(
            [
              [Mail, "A letter to yourself", ways.letter, "Opens in your mail program (.eml), to see it for real."],
              [Download, "Download HTML", ways.html, ""],
              [CodeXml, "Copy HTML", ways.copyHtml, ""],
              [TextQuote, "Copy as plain text", ways.copyPlain, ""],
              [FolderArchive, "Files for classic Outlook", ways.outlook, ""],
              [FileJson, "Settings file", ways.settings, "Opens here again, on any computer."],
            ] as const
          ).map(([Icon, label, run, hint]) => (
            <li key={label}>
              <button type="button" onClick={run}>
                <Icon size={19} strokeWidth={1.9} aria-hidden="true" />
                <span>
                  <span>{label}</span>
                  {hint && <small>{hint}</small>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
