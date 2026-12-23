"use client";
// The signature somebody is working on. The front page, the editor and the team page share it.
import { useCallback, useState, useSyncExternalStore } from "react";
import { writeIn } from "@/engine/fields";
import type { ProgramId } from "@/engine/programs";
import { shownConfig } from "@/engine/sample";
import type { FieldPath, SignatureConfig } from "@/engine/types";
import { asideOf, type Draft, type History, readKey, removeKeys, useDraft, useHistory } from "@/kit";
import { fromClassic, useClassicWork } from "@/kit/classic";
import { useLocale } from "@/use-locale";
import { CLASSIC, classicSaved, classicWork, isFresh, joined, KEYS, newWork, normalizeWork, readProgram, sameSaved, type Saved, savedOf, textOfSaved, type Work, written } from "./keep";

/** Names of what the kit keeps for this app. */
export const DRAFTS = { work: "signaturestudio.work", team: "signaturestudio.team" } as const;

/** Under these names the kit remembers what was taken over from the classic design. */
const SEEN = { work: "work", saved: "saved" } as const;

/** Some browsers refuse even the question for localStorage. */
const shelf = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export interface Working {
  doc: History<Work>;
  draft: Draft;
  work: Work;
  /** The signature as it is seen and copied: untouched texts of the example in the language of the app. */
  config: SignatureConfig;
  language: string;
  /** Changes the signature. Changes with the same label become one step to undo. */
  change: (next: (config: SignatureConfig) => SignatureConfig, label?: string) => void;
  /** Writes one text. `inTongue` is the language it belongs to, if the signature has several. */
  write: (path: FieldPath, value: string, inTongue?: string) => void;
}

export function useWork(): Working {
  const language = useLocale();
  const doc = useHistory<Work>(newWork);
  const { value: work, set, reset } = doc;
  // Nobody has to keep the untouched example. Once something was changed, everything counts, also the way back.
  const [begun, setBegun] = useState(false);
  if (!begun && !isFresh(work)) setBegun(true);
  const draft = useDraft<Work>(DRAFTS.work, begun ? work : null, (stored) => reset(normalizeWork(stored)));
  useClassicWork(SEEN.work, {
    ready: draft.ready,
    empty: !begun,
    read: () => {
      const place = shelf();
      const there = place && classicWork(place);
      return there ? JSON.stringify(there) : null;
    },
    open: (text) => {
      const there = normalizeWork(JSON.parse(text));
      (begun ? set : reset)({ ...there, activeId: entryHere(there.activeId) });
    },
  });

  const change = useCallback<Working["change"]>((next, label) => set((now) => ({ ...now, config: next(now.config) }), label), [set]);
  const write = useCallback<Working["write"]>((path, value, inTongue = "") => set((now) => written(now, writeIn(now.config, inTongue, path, value), path), `field:${inTongue}:${path}`), [set]);
  return { doc, draft, work, config: shownConfig(work.config, work.sample, language), language, change, write };
}

/* ------------------------------------------------- saved signatures */

const listeners = new Set<() => void>();
const publish = () => {
  for (const tell of listeners) tell();
};
/** Another tab has written something, in this design or in the classic one. */
const heard = ({ key }: StorageEvent) => {
  if (key === CLASSIC.saved) takeOver();
  publish();
};
const subscribe = (tell: () => void) => {
  if (!listeners.size) {
    window.addEventListener("storage", heard);
    takeOver();
  }
  listeners.add(tell);
  return () => {
    listeners.delete(tell);
    if (!listeners.size) window.removeEventListener("storage", heard);
  };
};
const none: readonly Saved[] = [];
let known: { text: string | null; list: readonly Saved[] } = { text: null, list: none };
const listNow = (): readonly Saved[] => {
  const text = shelf()?.getItem(KEYS.saved) ?? null;
  if (text !== known.text) known = { text, list: savedOf(text) };
  return known.list;
};

/** The saved signatures, also when another tab has just changed them. */
export const useSaved = (): readonly Saved[] => useSyncExternalStore(subscribe, listNow, () => none);

/** Changes the list as it is right now. False when this device has no room or refuses. */
export function changeSaved(next: (list: readonly Saved[]) => readonly Saved[]): boolean {
  try {
    window.localStorage.setItem(KEYS.saved, JSON.stringify(next(listNow())));
    return true;
  } catch {
    return false;
  } finally {
    publish();
  }
}

export const newId = (): string => crypto.randomUUID();

/** Puts what was saved in the classic design since the last time into the list here. What this browser refuses to store stays news. */
function takeOver(): void {
  const place = shelf();
  if (!place) return;
  const { news, taken } = fromClassic(SEEN.saved, classicSaved(place), textOfSaved);
  if (!news.length) return;
  const mine = listNow();
  const changedHere = new Set(fromClassic(SEEN.saved, mine, textOfSaved).news);
  if (changeSaved((list) => joined(list, news, (one) => changedHere.has(one), newId))) taken();
}

/** The entry of this list with the same signature as the one the classic design calls `id`, so that saving never overwrites another version. */
function entryHere(id: string | null): string | null {
  const place = shelf();
  if (!id || !place) return null;
  takeOver();
  const there = classicSaved(place).find((one) => one.id === id);
  return (there && listNow().find((one) => sameSaved(one, there))?.id) ?? null;
}

/* ------------------------------------------------------ mail program */

const programNow = (): ProgramId => {
  const place = shelf();
  return place ? readProgram(place) : "gmail";
};
export const useProgram = (): ProgramId => useSyncExternalStore(subscribe, programNow, () => "gmail");
export function chooseProgram(id: ProgramId): void {
  try {
    window.localStorage.setItem(KEYS.program, id);
  } catch {
    // Then it is chosen anew next time.
  }
  publish();
}

/* --------------------------------------------------------- everything */

/** Whether there is a signature in work, in this design or the classic one, or the list of a team. For the page that offers to delete them. */
export async function whatIsKept(): Promise<{ work: boolean; team: boolean }> {
  const place = shelf();
  const [work, team] = await Promise.all([readKey(DRAFTS.work), readKey(DRAFTS.team)]);
  return { work: work !== undefined || Boolean(place && classicWork(place)), team: team !== undefined };
}

/**
 * Removes the work of both designs, versions kept for another tab too. Language and colours stay.
 * Nothing else in this design deletes what the classic one has saved.
 */
export async function clearAll(): Promise<void> {
  const place = shelf();
  for (const key of [...Object.values(KEYS), ...Object.values(CLASSIC)]) place?.removeItem(key);
  // The same signature is news again when somebody saves it once more.
  for (const name of Object.values(SEEN)) fromClassic(name, []).taken();
  publish();
  await removeKeys(Object.values(DRAFTS).flatMap((name) => [name, asideOf(name)]));
}
