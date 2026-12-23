"use client";
// What all panels of the editor share.
import { createContext, use } from "react";
import type { Finding, Target } from "@/engine/checks";
import type { FieldPath, PictureKind, SignatureConfig } from "@/engine/types";

export interface Editing {
  /** The signature in the language somebody is writing. */
  config: SignatureConfig;
  /** The signature itself, with all its languages. */
  main: SignatureConfig;
  /** The further language that is being written, or "" for the main one. */
  tongue: string;
  findings: readonly Finding[];
  write: (path: FieldPath, value: string) => void;
  change: (next: (config: SignatureConfig) => SignatureConfig, label?: string) => void;
  /** Asks for a picture file. */
  pickPicture: (kind: PictureKind) => void;
  savePicture: (kind: PictureKind) => void;
}

export const EditingContext = createContext<Editing | null>(null);

export function useEditing(): Editing {
  const editing = use(EditingContext);
  if (!editing) throw new Error("This part belongs into the editor.");
  return editing;
}

export type Tab = "person" | "links" | "extras" | "look";

/** Where a field lives. */
export const tabOf = (target: Target): Tab =>
  target.startsWith("style.") ? "look" : target === "socials" || /^(whatsapp|cta|meeting)\./.test(target) ? "links" : /^(banner|disclaimer)\./.test(target) ? "extras" : "person";
