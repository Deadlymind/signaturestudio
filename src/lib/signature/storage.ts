import { createDefaultConfig, normalizeConfig } from "./defaults";
import { freshSample, restoreSample, sampleKeys, type WorkingConfig } from "./sample";
import { t } from "@/i18n";
import type { SavedSignature } from "./types";

const CURRENT_KEY = "signaturestudio:current:v1";
const SAMPLE_KEY = "signaturestudio:sample-fields:v1";
const SAVED_KEY = "signaturestudio:saved:v1";

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    // Quota exceeded or storage disabled (private mode) — the editor keeps working in memory.
    return false;
  }
}

export interface DraftState {
  config: WorkingConfig;
  activeId: string | null;
}

export function loadDraft(): DraftState {
  const data = read(CURRENT_KEY);
  if (data && typeof data === "object" && "config" in data) {
    const d = data as { config: unknown; activeId?: unknown };
    const activeId = typeof d.activeId === "string" ? d.activeId : null;
    const config = normalizeConfig(d.config);
    const keys = read(SAMPLE_KEY);
    // Recognize the untouched demo saved by older versions, never individual
    // matching strings from an edited, imported or named signature.
    if (keys === null && !activeId && JSON.stringify(config) === JSON.stringify(createDefaultConfig())) {
      return { config: freshSample(), activeId };
    }
    return { config: restoreSample(config, keys), activeId };
  }
  return { config: freshSample(), activeId: null };
}

export function saveDraft(state: DraftState): boolean {
  const stored = write(CURRENT_KEY, state);
  return stored && write(SAMPLE_KEY, state.config[sampleKeys] ?? []);
}

export function loadSaved(): SavedSignature[] {
  const data = read(SAVED_KEY);
  if (!Array.isArray(data)) return [];
  return data
    .filter((s): s is Record<string, unknown> => typeof s === "object" && s !== null)
    .map((s) => ({
      id: typeof s.id === "string" ? s.id : newId(),
      name: typeof s.name === "string" && s.name.trim() ? s.name.slice(0, 80) : t("Untitled signature"),
      updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : new Date(0).toISOString(),
      config: normalizeConfig(s.config),
    }));
}

export function storeSaved(list: SavedSignature[]): boolean {
  return write(SAVED_KEY, list);
}

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
