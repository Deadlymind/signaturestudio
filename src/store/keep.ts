// What stays on this device. The classic design of this app keeps its own work under names of its own:
// this design reads it and never writes there.
import { isObj, normalizeConfig } from "@/engine/normal";
import { programOf, type ProgramId } from "@/engine/programs";
import { isUntouched, SAMPLE_FIELDS, sampleConfig, sampleFieldsOf } from "@/engine/sample";
import type { FieldPath, SavedSignature, SignatureConfig } from "@/engine/types";

/** The signature somebody is working on. */
export interface Work {
  config: SignatureConfig;
  /** The entry of the list it belongs to. */
  activeId: string | null;
  /** Texts that are still the example's. */
  sample: FieldPath[];
}

/** Reading is all that happens here. */
type Place = Pick<Storage, "getItem">;

/** What the classic design writes: the signature in work, which of its texts are the example's, and the saved ones. */
export const CLASSIC = { current: "signaturestudio:current:v1", sample: "signaturestudio:sample-fields:v1", saved: "signaturestudio:saved:v1" } as const;
/** What this design writes itself. The signature in work and the list of a team are in the store of the kit. */
export const KEYS = { saved: "signaturestudio.saved", program: "signaturestudio.program" } as const;

export const newWork = (): Work => ({ config: sampleConfig(), activeId: null, sample: [...SAMPLE_FIELDS] });

export const isFresh = (work: Work): boolean => !work.activeId && work.sample.length > 0 && isUntouched(work.config);

function read(place: Place, key: string): unknown {
  try {
    const text = place.getItem(key);
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** A stored draft, checked field by field. */
export function normalizeWork(input: unknown): Work {
  const data = isObj(input) ? input : {};
  const config = normalizeConfig(data.config);
  return { config, activeId: typeof data.activeId === "string" ? data.activeId : null, sample: sampleFieldsOf(config, data.sample) };
}

/** The signature that is open in the classic design, or null when there is none or when it is only its example. */
export function classicWork(place: Place): Work | null {
  const data = read(place, CLASSIC.current);
  if (!isObj(data) || !isObj(data.config)) return null;
  const noted = read(place, CLASSIC.sample);
  const work = normalizeWork({ ...data, sample: noted });
  if (!work.activeId && isUntouched(work.config)) return null;
  // As long as nobody has picked a side, the classic design notes it among the texts and follows the language.
  const { style } = work.config;
  const open = Array.isArray(noted) && noted.includes("style.alignment") && style.alignment === "left";
  return open ? { ...work, config: { ...work.config, style: { ...style, alignment: "" } } } : work;
}

export type Saved = SavedSignature & { sample: FieldPath[] };

/** The list as it is stored, in this design or in the classic one. */
export function savedOf(text: string | null): Saved[] {
  let data: unknown;
  try {
    data = JSON.parse(text ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const list: Saved[] = [];
  for (const [i, one] of data.entries()) {
    if (!isObj(one)) continue;
    const id = typeof one.id === "string" && one.id && !list.some((other) => other.id === one.id) ? one.id : `restored-${i}`;
    const config = normalizeConfig(one.config);
    const at = typeof one.updatedAt === "string" && !Number.isNaN(Date.parse(one.updatedAt)) ? one.updatedAt : new Date(0).toISOString();
    list.push({ id, name: typeof one.name === "string" ? one.name.slice(0, 80).trim() : "", updatedAt: at, config, sample: sampleFieldsOf(config, one.sample) });
  }
  return list;
}

export const classicSaved = (place: Place): Saved[] => {
  try {
    return savedOf(place.getItem(CLASSIC.saved));
  } catch {
    return [];
  }
};

/** What changes when a saved signature does. The day it was saved is no change. */
export const textOfSaved = ({ id, name, config }: Saved): string => JSON.stringify([id, name, config]);

/** The same signature under the same name. */
export const sameSaved = (a: Saved, b: Saved): boolean => a.name === b.name && JSON.stringify(a.config) === JSON.stringify(b.config);

/**
 * The list with what is news in the classic design. An entry takes on its new version, but if somebody has changed
 * it here as well, both stay, one above the other.
 */
export function joined(mine: readonly Saved[], news: readonly Saved[], changedHere: (one: Saved) => boolean, newId: () => string): Saved[] {
  const list = [...mine];
  const added: Saved[] = [];
  for (const one of news) {
    const at = list.findIndex(({ id }) => id === one.id);
    if (at >= 0 && !changedHere(list[at])) list[at] = one;
    else if (!list.some((other) => sameSaved(other, one))) added.push(at < 0 ? one : { ...one, id: newId() });
  }
  return [...added, ...list];
}

/** Puts an entry where it was: undoing a deletion must not change the order of the list. */
export const putBack = (list: readonly Saved[], entry: Saved, at: number): Saved[] => (list.some((one) => one.id === entry.id) ? list.map((one) => (one.id === entry.id ? entry : one)) : [...list.slice(0, at), entry, ...list.slice(at)]);

/* ------------------------------------------------------------ settings file */

export interface SettingsFile {
  app: "SignatureStudio";
  version: 1;
  exportedAt: string;
  name: string;
  config: SignatureConfig;
}

export const settingsFile = (config: SignatureConfig, name: string, when: Date): SettingsFile => ({ app: "SignatureStudio", version: 1, exportedAt: when.toISOString(), name, config });

export type FileFault = "json" | "none" | "other";

/** A file of this app, or a bare signature in the same shape. */
export function readSettings(text: string): { name: string; config: SignatureConfig } | FileFault {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    return "json";
  }
  if (!isObj(data)) return "none";
  const raw = isObj(data.config) ? data.config : data;
  if (!isObj(raw.details) && !isObj(raw.style)) return "other";
  const config = normalizeConfig(raw);
  return { name: typeof data.name === "string" && data.name.trim() ? data.name.trim().slice(0, 80) : config.details.fullName, config };
}

export const readProgram = (place: Place): ProgramId => {
  try {
    return programOf(place.getItem(KEYS.program)).id;
  } catch {
    return programOf(null).id;
  }
};

/** What a person writes is theirs from then on. */
export const written = (work: Work, config: SignatureConfig, ...paths: readonly FieldPath[]): Work => ({ ...work, config, sample: work.sample.filter((path) => !paths.includes(path)) });
