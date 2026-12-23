"use client";

import { ChevronDown, FilePlus2, FileUp, FileDown, FolderOpen, Pencil, Save, SaveAll, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { t } from "@/i18n";
import { NamedNotice } from "./notices";
import { useLocale } from "@/use-locale";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseConfigFile } from "@/lib/signature/export";
import { useEditor } from "./store";
import { useExportActions } from "./use-export";

type NameDialog = { mode: "save-as" | "rename"; id?: string; initial: string } | null;

function formatDate(iso: string, lang: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(lang, { month: "short", day: "numeric", year: "numeric" });
}

export function SavedMenu() {
  const lang = useLocale();
  const store = useEditor();
  const { saved, activeId, activeName, isDirty } = store;
  const { exportJson } = useExportActions();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<NameDialog>(null);
  const [name, setName] = useState("");

  const openDialog = (d: NonNullable<NameDialog>) => {
    setName(d.initial);
    setDialog(d);
  };

  const handleSave = () => {
    if (activeId && saved.some((s) => s.id === activeId)) {
      store.save();
      toast.success("Saved", { description: <NamedNotice message="“{name}” is stored in this browser." name={activeName} /> });
    } else {
      openDialog({ mode: "save-as", initial: activeName });
    }
  };

  const submitName = () => {
    if (!dialog) return;
    const value = name.trim() || t("Untitled signature");
    if (dialog.mode === "save-as") {
      store.saveAs(value);
      toast.success("Saved", { description: <NamedNotice message="“{name}” is stored in this browser." name={value} /> });
    } else if (dialog.id) {
      store.rename(dialog.id, value);
    }
    setDialog(null);
  };

  // Ctrl/Cmd+S saves instead of opening the browser's "Save page" dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!dialog) handleSave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const handleNew = () => {
    store.createNew();
    toast("Started a new signature", { action: { label: "Undo", onClick: () => store.undo() } });
  };

  const handleDelete = (id: string) => {
    const entry = saved.find((s) => s.id === id);
    if (!entry) return;
    store.remove(id);
    toast(<NamedNotice message="Deleted “{name}”" name={entry.name} />, { action: { label: "Undo", onClick: () => store.restore(entry) } });
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 1_000_000) {
      toast.error("That file is too large to be a signature configuration.");
      return;
    }
    try {
      const contents = await file.text().catch(() => {
        throw new Error("This file could not be read.");
      });
      const { config, name: importedName } = parseConfigFile(contents);
      store.importConfig(config, importedName);
      toast.success("Configuration imported", { description: <NamedNotice message="“{name}” was added to your saved signatures." name={importedName} /> });
    } catch (e) {
      toast.error("Import failed", { description: e instanceof Error ? e.message : "Unknown error" });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      <div className="flex min-w-0 items-center gap-1 max-[700px]:gap-1! max-[391px]:px-0!">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="min-h-8 min-w-0 max-w-[220px] shrink gap-1.5 px-2">
              <span dir="auto" translate="no" className="truncate text-sm font-medium">{activeName}</span>
              {isDirty && <span className="size-1.5 shrink-0 rounded-full bg-amber-500" aria-label="Unsaved changes" />}
              <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-72">
            <DropdownMenuItem onSelect={handleSave}>
              <Save /> Save
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => openDialog({ mode: "save-as", initial: t("{name} copy", { name: activeName }) })}>
              <SaveAll /> Save as new…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={handleNew}>
              <FilePlus2 /> New signature
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => fileRef.current?.click()}>
              <FileUp /> Import configuration (.json)
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={exportJson}>
              <FileDown /> Export configuration (.json)
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel className="text-xs text-muted-foreground">
              <span translate="no">{t("Saved in this browser ({count})", { count: saved.length.toLocaleString(lang) })}</span>
            </DropdownMenuLabel>
            {saved.length === 0 && <p className="px-2 pb-2 text-xs text-muted-foreground">Nothing saved yet. Your draft is still autosaved.</p>}
            <div className="max-h-64 overflow-y-auto">
              {saved.map((s) => (
                <div key={s.id} className="group flex items-center gap-1">
                  <DropdownMenuItem className="min-w-0 flex-1" onSelect={() => store.open(s.id)}>
                    <FolderOpen />
                    <span className="min-w-0 flex-1">
                      <span dir="auto" translate="no" className="block truncate">{s.name}</span>
                      <span className="block text-[11px] text-muted-foreground">{formatDate(s.updatedAt, lang)}</span>
                    </span>
                    {s.id === activeId && <span className="text-[10px] font-medium text-primary">OPEN</span>}
                  </DropdownMenuItem>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    translate="no"
                    aria-label={t("Rename {name}", { name: s.name })}
                    onClick={() => openDialog({ mode: "rename", id: s.id, initial: s.name })}
                  >
                    <Pencil />
                  </Button>
                  <Button variant="ghost" size="icon-xs" translate="no" aria-label={t("Delete {name}", { name: s.name })} onClick={() => handleDelete(s.id)}>
                    <Trash2 />
                  </Button>
                </div>
              ))}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="icon-sm" onClick={handleSave} aria-label="Save signature" title="Save signature" className="hidden sm:inline-flex">
          <Save />
        </Button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => handleImport(e.target.files?.[0])}
      />

      <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitName();
            }}
            className="grid gap-4"
          >
            <DialogHeader>
              <DialogTitle>{dialog?.mode === "rename" ? "Rename signature" : "Save signature"}</DialogTitle>
              <DialogDescription>Saved signatures are stored only in this browser&apos;s local storage.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              <Label htmlFor="signature-name">Name</Label>
              <Input id="signature-name" dir="auto" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoFocus />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
