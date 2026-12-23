"use client";

import { type ClipboardEvent, type FocusEvent, type FormEvent, type KeyboardEvent, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { bothWays } from "@/engine/dark";
import { readField } from "@/engine/fields";
import { esc } from "@/engine/links";
import { renderSignature, type RenderOptions } from "@/engine/render";
import { FIELDS, type FieldPath, type SignatureConfig } from "@/engine/types";
import { t } from "@/i18n";
import { pictureFrom } from "./pictures";

/** What each line is called while somebody writes into it, and what stands there while it is empty. */
export const LINE_NAMES: Partial<Record<FieldPath, string>> = {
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
  "whatsapp.label": "WhatsApp link text",
  "cta.text": "Button text",
  "meeting.text": "Meeting button text",
  "disclaimer.text": "Notice",
};

const fieldOf = (target: EventTarget | null): HTMLElement | null => (target instanceof HTMLElement ? target.closest<HTMLElement>("[data-field]") : null);
const pathOf = (field: HTMLElement): FieldPath => field.dataset.field as FieldPath;
/** What stands in a line. Browsers like to add a line break at the end. */
const textOf = (field: HTMLElement): string => field.innerText.replace(/\u00a0/g, " ").replace(/\n$/, "");

interface WrittenProps {
  config: SignatureConfig;
  options?: RenderOptions;
  /** Says what the whole thing is. */
  label: string;
  className?: string;
  /** Takes on the light or dark colours of the page. */
  follows?: boolean;
  /** Changes the finished HTML, for example into its dark version. */
  through?: (html: string) => string;
  /** What is really written in a line. In a further language an empty line shows the text of the main one. */
  read?: (path: FieldPath) => string;
  onWrite: (path: FieldPath, value: string) => void;
}

/**
 * A signature somebody can write in, line by line. The HTML is the engine's own. While somebody
 * writes, it is left alone, so that the cursor stays where it is; afterwards it is drawn again.
 */
export function Written({ config, options, label, className = "", follows, through, read, onWrite }: WrittenProps) {
  const html = useMemo(() => {
    const plain = renderSignature(config, { picture: pictureFrom(config.local), ...options, screen: true });
    const drawn = follows ? bothWays(plain) : (through?.(plain) ?? plain);
    return drawn.replace(/ data-field="([\w.]+)"/g, (whole, path: FieldPath) => {
      const name = LINE_NAMES[path];
      if (!name) return whole;
      return `${whole} contenteditable="plaintext-only" role="textbox" tabindex="0" spellcheck="false" aria-label="${esc(t(name))}" data-hint="${esc(t(name))}"${path === "disclaimer.text" ? ' aria-multiline="true"' : ""}`;
    });
  }, [config, options, follows, through]);

  // React sets the first version and never touches it again: the effect below decides when.
  const [first] = useState(html);
  const box = useRef<HTMLDivElement>(null);
  const drawn = useRef(first);
  const [left, setLeft] = useState(0);

  const draw = useCallback((next: string) => {
    const root = box.current;
    if (!root) return;
    root.innerHTML = next;
    drawn.current = next;
  }, []);

  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    // Firefox before 136 does not know the plain kind.
    for (const field of root.querySelectorAll<HTMLElement>("[contenteditable]")) if (!field.isContentEditable) field.contentEditable = "true";
  }, [html, left]);

  useLayoutEffect(() => {
    const root = box.current;
    if (!root || drawn.current === html) return;
    const field = root.contains(document.activeElement) ? fieldOf(document.activeElement) : null;
    if (!field) return draw(html);
    const path = pathOf(field);
    // The change came from this very line: it stands there already.
    if (textOf(field).trim() === (read ? read(path) : readField(config, path)).trim()) return;
    draw(html);
    const again = root.querySelector<HTMLElement>(`[data-field="${path}"]`);
    again?.focus();
    if (again) getSelection()?.selectAllChildren(again);
    getSelection()?.collapseToEnd();
  }, [html, config, read, draw, left]);

  const write = (event: FormEvent) => {
    const field = fieldOf(event.target);
    if (!field) return;
    const path = pathOf(field);
    const text = textOf(field);
    const most = FIELDS[path];
    if (text.length > most) {
      field.textContent = text.slice(0, most);
      getSelection()?.selectAllChildren(field);
      getSelection()?.collapseToEnd();
    }
    // Without its last letter a line may keep an invisible break, which would hide the hint.
    if (!text) field.replaceChildren();
    onWrite(path, text.slice(0, most));
  };
  const press = (event: KeyboardEvent) => {
    const field = fieldOf(event.target);
    if (!field) return;
    if (event.key === "Escape" || (event.key === "Enter" && !event.nativeEvent.isComposing && pathOf(field) !== "disclaimer.text")) {
      event.preventDefault();
      field.blur();
    }
  };
  const paste = (event: ClipboardEvent) => {
    const field = fieldOf(event.target);
    if (!field) return;
    event.preventDefault();
    const text = event.clipboardData.getData("text/plain");
    document.execCommand("insertText", false, pathOf(field) === "disclaimer.text" ? text : text.replace(/\s*\r?\n\s*/g, " ").trim());
  };
  const leave = (event: FocusEvent) => {
    // From line to line everything stays where it is, so that a click finds what it aimed at.
    if (!(event.relatedTarget instanceof Node && box.current?.contains(event.relatedTarget))) setLeft((n) => n + 1);
  };

  return (
    // The lines inside are the fields. This only says what they belong to.
    <div
      ref={box}
      className={`sig written ${className}`}
      translate="no"
      data-user-content=""
      data-preview=""
      role="group"
      aria-label={label}
      onInput={write}
      onKeyDown={press}
      onPaste={paste}
      onDrop={(event) => {
        // Text dropped from elsewhere would bring its look along. Files are for the page around.
        if (![...event.dataTransfer.types].includes("Files")) event.preventDefault();
      }}
      onBlur={leave}
      dangerouslySetInnerHTML={{ __html: first }}
    />
  );
}
