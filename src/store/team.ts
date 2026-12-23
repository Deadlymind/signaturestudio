import type { Extras } from "@/engine/parcel";
import { isObj } from "@/engine/normal";
import { normalizeTeam, type Team } from "@/engine/team";

/** The list of a team and the signature it is written into. */
export interface TeamWork {
  team: Team | null;
  /** The saved signature everybody gets, or "" for the one that is open in the editor. */
  design: string;
}
/** What is kept in this browser: also what goes into the ZIP, which is no step to undo. */
export interface KeptTeam extends TeamWork {
  extras: Extras;
}

export const noTeam: TeamWork = { team: null, design: "" };
export const noExtras: Extras = { html: false, outlook: false, text: false };

export function normalizeKeptTeam(input: unknown): KeptTeam {
  if (!isObj(input)) return { ...noTeam, extras: noExtras };
  const extras = isObj(input.extras) ? input.extras : {};
  return {
    team: normalizeTeam(input.team),
    design: typeof input.design === "string" ? input.design : "",
    extras: { html: extras.html === true, outlook: extras.outlook === true, text: extras.text === true },
  };
}
