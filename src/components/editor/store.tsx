"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from "react";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { normalizeConfig } from "@/lib/signature/defaults";
import { displayConfig, freshSample, sampleKeys, type WorkingConfig } from "@/lib/signature/sample";
import { renderPlainText, renderSignature } from "@/lib/signature/render";
import { loadDraft, loadSaved, newId, saveDraft, storeSaved } from "@/lib/signature/storage";
import { analyzeConfig, type Issue } from "@/lib/signature/validate";
import { TEMPLATES } from "@/lib/signature/constants";
import type { SavedSignature, SignatureConfig, SocialLink, SocialNetwork, TemplateId } from "@/lib/signature/types";

type ObjectSection = "details" | "style" | "cta" | "meeting" | "whatsapp" | "banner" | "disclaimer";

interface EditorStore {
  config: SignatureConfig;
  html: string;
  plainText: string;
  issues: Issue[];
  update: <K extends ObjectSection>(section: K, patch: Partial<SignatureConfig[K]>) => void;
  setTemplate: (id: TemplateId) => void;
  updateSocial: (network: SocialNetwork, patch: Partial<SocialLink>) => void;
  moveSocial: (network: SocialNetwork, direction: -1 | 1) => void;
  replaceConfig: (config: SignatureConfig) => void;

  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;

  saved: SavedSignature[];
  activeId: string | null;
  activeName: string;
  isDirty: boolean;
  save: (name?: string) => void;
  saveAs: (name: string) => void;
  open: (id: string) => void;
  remove: (id: string) => void;
  restore: (entry: SavedSignature) => void;
  rename: (id: string, name: string) => void;
  createNew: () => void;
  importConfig: (config: SignatureConfig, name: string) => void;
  storageOk: boolean;
}

const Ctx = createContext<EditorStore | null>(null);

export function useEditor(): EditorStore {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useEditor must be used inside <EditorProvider>");
  return ctx;
}

/** Most undo steps kept. */
const HISTORY_LIMIT = 100;
/** Edits to the same field closer together than this become one undo step (typing a word). */
const COALESCE_MS = 800;

interface HistoryState {
  config: WorkingConfig;
  past: WorkingConfig[];
  future: WorkingConfig[];
  /** Field key and time of the last edit, used to group rapid edits of one field. */
  lastKey: string | null;
  lastAt: number;
}

type HistoryAction =
  | { type: "change"; recipe: (c: WorkingConfig) => WorkingConfig; key: string | null; at: number }
  | { type: "undo" }
  | { type: "redo" };

function historyReducer(state: HistoryState, action: HistoryAction): HistoryState {
  switch (action.type) {
    case "change": {
      const next = action.recipe(state.config);
      if (next === state.config) return state;
      const coalesce = action.key !== null && action.key === state.lastKey && action.at - state.lastAt < COALESCE_MS;
      return {
        config: next,
        past: coalesce ? state.past : [...state.past, state.config].slice(-HISTORY_LIMIT),
        future: [],
        lastKey: action.key,
        lastAt: action.at,
      };
    }
    case "undo": {
      if (!state.past.length) return state;
      return {
        config: state.past[state.past.length - 1],
        past: state.past.slice(0, -1),
        future: [state.config, ...state.future],
        lastKey: null,
        lastAt: 0,
      };
    }
    case "redo": {
      if (!state.future.length) return state;
      return {
        config: state.future[0],
        past: [...state.past, state.config],
        future: state.future.slice(1),
        lastKey: null,
        lastAt: 0,
      };
    }
  }
}

/** Initial state is read synchronously — this provider only ever renders on the client (ssr: false). */
function initialState() {
  const draft = loadDraft();
  const params = new URLSearchParams(window.location.search);
  const t = params.get("template");
  if (t && TEMPLATES.some((x) => x.id === t)) draft.config = { ...draft.config, templateId: t as TemplateId };
  return draft;
}

export function EditorProvider({ children }: { children: React.ReactNode }) {
  const [initial] = useState(initialState);
  const [history, dispatch] = useReducer(historyReducer, {
    config: initial.config,
    past: [],
    future: [],
    lastKey: null,
    lastAt: 0,
  });
  const lang = useLocale();
  const raw = history.config;
  const config = useMemo(() => displayConfig(raw, lang), [raw, lang]);
  /** Every config change goes through here so it can be undone. */
  const change = useCallback((recipe: (c: WorkingConfig) => WorkingConfig, key: string | null = null) => {
    dispatch({ type: "change", recipe, key, at: Date.now() });
  }, []);
  const undo = useCallback(() => dispatch({ type: "undo" }), []);
  const redo = useCallback(() => dispatch({ type: "redo" }), []);
  const [activeId, setActiveId] = useState<string | null>(initial.activeId);
  const [saved, setSaved] = useState<SavedSignature[]>(loadSaved);
  const [storageOk, setStorageOk] = useState(true);

  // Another tab changed the saved list: take it, or the next save here would write this tab's old list over it.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === "signaturestudio:saved:v1") setSaved(loadSaved());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // The ?template= of a link from the home page is used once: left in the address, every reload put that
  // template back over the one chosen since.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has("template")) {
      url.searchParams.delete("template");
      window.history.replaceState(window.history.state, "", url);
    }
  }, []);

  // Autosave the working draft (debounced).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const ok = saveDraft({ config: raw, activeId });
      if (!ok) setStorageOk(false);
      // The browser's storage is full or closed: the button for the design opens a tab of its own then, so that this page stays.
      window.loadoutOpenWork = !ok;
    }, 300);
    return () => window.clearTimeout(t);
  }, [raw, activeId]);

  const persist = useCallback((list: SavedSignature[]) => {
    setSaved(list);
    if (!storeSaved(list)) setStorageOk(false);
  }, []);

  const update = useCallback(<K extends ObjectSection>(section: K, patch: Partial<SignatureConfig[K]>) => {
    const edited = Object.keys(patch).map((field) => `${section}.${field}`);
    change((c) => ({
      ...c,
      [section]: { ...c[section], ...patch },
      [sampleKeys]: c[sampleKeys]?.filter((key) => !edited.includes(key)),
    }), edited.join(","));
  }, [change]);

  const setTemplate = useCallback(
    (id: TemplateId) => change((c) => (c.templateId === id ? c : { ...c, templateId: id })),
    [change],
  );

  const updateSocial = useCallback((network: SocialNetwork, patch: Partial<SocialLink>) => {
    change(
      (c) => ({ ...c, socials: c.socials.map((s) => (s.network === network ? { ...s, ...patch } : s)) }),
      `social:${network}:${Object.keys(patch).join(",")}`,
    );
  }, [change]);

  const moveSocial = useCallback((network: SocialNetwork, direction: -1 | 1) => {
    change((c) => {
      const i = c.socials.findIndex((s) => s.network === network);
      const j = i + direction;
      if (i < 0 || j < 0 || j >= c.socials.length) return c;
      const socials = [...c.socials];
      [socials[i], socials[j]] = [socials[j], socials[i]];
      return { ...c, socials };
    });
  }, [change]);

  const replaceConfig = useCallback((next: SignatureConfig) => change(() => normalizeConfig(next)), [change]);

  const active = saved.find((s) => s.id === activeId) ?? null;
  const activeName = active?.name ?? (config.details.fullName.trim() || t("Untitled signature"));
  const isDirty = !active || JSON.stringify(active.config) !== JSON.stringify(config);

  const saveAs = useCallback(
    (name: string) => {
      const entry: SavedSignature = { id: newId(), name: name.trim() || t("Untitled signature"), updatedAt: new Date().toISOString(), config };
      persist([entry, ...saved]);
      setActiveId(entry.id);
    },
    [config, saved, persist],
  );

  const save = useCallback(
    (name?: string) => {
      if (!activeId || !saved.some((s) => s.id === activeId)) {
        saveAs(name ?? activeName);
        return;
      }
      persist(
        saved.map((s) =>
          s.id === activeId ? { ...s, name: name?.trim() || s.name, config, updatedAt: new Date().toISOString() } : s,
        ),
      );
    },
    [activeId, saved, config, activeName, persist, saveAs],
  );

  const open = useCallback(
    (id: string) => {
      const entry = saved.find((s) => s.id === id);
      if (!entry) return;
      change(() => entry.config);
      setActiveId(id);
    },
    [saved, change],
  );

  const remove = useCallback(
    (id: string) => {
      persist(saved.filter((s) => s.id !== id));
      if (id === activeId) setActiveId(null);
    },
    [saved, activeId, persist],
  );

  const restore = useCallback(
    (entry: SavedSignature) => {
      // Read from storage, not from `saved`: the Undo button of the delete toast holds the list from before the
      // delete, which still had the entry, so Undo used to do nothing.
      const current = loadSaved();
      if (!current.some((s) => s.id === entry.id)) persist([entry, ...current]);
    },
    [persist],
  );

  const rename = useCallback(
    (id: string, name: string) => {
      persist(saved.map((s) => (s.id === id ? { ...s, name: name.trim() || s.name } : s)));
    },
    [saved, persist],
  );

  const createNew = useCallback(() => {
    change(() => freshSample());
    setActiveId(null);
  }, [change]);

  const importConfig = useCallback(
    (next: SignatureConfig, name: string) => {
      const entry: SavedSignature = { id: newId(), name, updatedAt: new Date().toISOString(), config: next };
      change(() => next);
      persist([entry, ...saved]);
      setActiveId(entry.id);
    },
    [saved, persist, change],
  );

  const html = useMemo(() => renderSignature(config), [config]);
  const plainText = useMemo(() => renderPlainText(config), [config]);
  const issues = useMemo(() => analyzeConfig(config, html.length), [config, html]);

  const value: EditorStore = {
    config,
    html,
    plainText,
    issues,
    update,
    setTemplate,
    updateSocial,
    moveSocial,
    replaceConfig,
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    saved,
    activeId,
    activeName,
    isDirty,
    save,
    saveAs,
    open,
    remove,
    restore,
    rename,
    createNew,
    importConfig,
    storageOk,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
