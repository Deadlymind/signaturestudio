"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createDefaultConfig, normalizeConfig } from "@/lib/signature/defaults";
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
  const [config, setConfig] = useState<SignatureConfig>(initial.config);
  const [activeId, setActiveId] = useState<string | null>(initial.activeId);
  const [saved, setSaved] = useState<SavedSignature[]>(loadSaved);
  const [storageOk, setStorageOk] = useState(true);

  // Autosave the working draft (debounced).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const ok = saveDraft({ config, activeId });
      if (!ok) setStorageOk(false);
    }, 300);
    return () => window.clearTimeout(t);
  }, [config, activeId]);

  const persist = useCallback((list: SavedSignature[]) => {
    setSaved(list);
    if (!storeSaved(list)) setStorageOk(false);
  }, []);

  const update = useCallback(<K extends ObjectSection>(section: K, patch: Partial<SignatureConfig[K]>) => {
    setConfig((c) => ({ ...c, [section]: { ...c[section], ...patch } }));
  }, []);

  const setTemplate = useCallback((id: TemplateId) => setConfig((c) => ({ ...c, templateId: id })), []);

  const updateSocial = useCallback((network: SocialNetwork, patch: Partial<SocialLink>) => {
    setConfig((c) => ({ ...c, socials: c.socials.map((s) => (s.network === network ? { ...s, ...patch } : s)) }));
  }, []);

  const moveSocial = useCallback((network: SocialNetwork, direction: -1 | 1) => {
    setConfig((c) => {
      const i = c.socials.findIndex((s) => s.network === network);
      const j = i + direction;
      if (i < 0 || j < 0 || j >= c.socials.length) return c;
      const socials = [...c.socials];
      [socials[i], socials[j]] = [socials[j], socials[i]];
      return { ...c, socials };
    });
  }, []);

  const replaceConfig = useCallback((next: SignatureConfig) => setConfig(normalizeConfig(next)), []);

  const active = saved.find((s) => s.id === activeId) ?? null;
  const activeName = active?.name ?? (config.details.fullName.trim() ? `${config.details.fullName.trim()}` : "Untitled signature");
  const isDirty = !active || JSON.stringify(active.config) !== JSON.stringify(config);

  const saveAs = useCallback(
    (name: string) => {
      const entry: SavedSignature = { id: newId(), name: name.trim() || "Untitled signature", updatedAt: new Date().toISOString(), config };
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
      setConfig(entry.config);
      setActiveId(id);
    },
    [saved],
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
      if (!saved.some((s) => s.id === entry.id)) persist([entry, ...saved]);
    },
    [saved, persist],
  );

  const rename = useCallback(
    (id: string, name: string) => {
      persist(saved.map((s) => (s.id === id ? { ...s, name: name.trim() || s.name } : s)));
    },
    [saved, persist],
  );

  const createNew = useCallback(() => {
    setConfig(createDefaultConfig());
    setActiveId(null);
  }, []);

  const importConfig = useCallback(
    (next: SignatureConfig, name: string) => {
      const entry: SavedSignature = { id: newId(), name, updatedAt: new Date().toISOString(), config: next };
      setConfig(next);
      persist([entry, ...saved]);
      setActiveId(entry.id);
    },
    [saved, persist],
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
