"use client";

import { LanguageMenu } from "../../app/language";
import { BookOpen, Copy, Eye, LayoutTemplate, Paintbrush, PencilLine, Redo2, Share2, Sparkles, Undo2, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CompatibilityNote, InstallGuide } from "@/components/install-guide";
import { LogoMark } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { DetailsPanel } from "./panels/details-panel";
import { ExtrasPanel } from "./panels/extras-panel";
import { SocialPanel } from "./panels/social-panel";
import { StylePanel } from "./panels/style-panel";
import { TemplatePanel } from "./panels/template-panel";
import { PreviewPanel } from "./preview-panel";
import { SavedMenu } from "./saved-menu";
import { EditorProvider, useEditor } from "./store";
import { useExportActions } from "./use-export";

const TABS = [
  { id: "templates", label: "Templates", icon: LayoutTemplate, Panel: TemplatePanel },
  { id: "details", label: "Details", icon: UserRound, Panel: DetailsPanel },
  { id: "social", label: "Social", icon: Share2, Panel: SocialPanel },
  { id: "extras", label: "Extras", icon: Sparkles, Panel: ExtrasPanel },
  { id: "style", label: "Style", icon: Paintbrush, Panel: StylePanel },
] as const;

export default function Editor() {
  return (
    <EditorProvider>
      <EditorLayout />
    </EditorProvider>
  );
}

function EditorLayout() {
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [tab, setTab] = useState<string>("details");
  const { storageOk } = useEditor();
  const { copySignature } = useExportActions();

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur sm:px-4">
        <Link href="/" aria-label="SignatureStudio home" className="shrink-0">
          <LogoMark />
        </Link>
        {/* Below 700 px every pixel is needed since the button for the other design stands here. */}
        <div className="mx-1 hidden h-5 w-px bg-border min-[700px]:block" />
        <SavedMenu />
        <HistoryButtons />
        {/* On the smallest phones that button is on the page before, not in this bar. */}
        <div className="ms-auto flex shrink-0 items-center gap-1 max-[700px]:gap-1! max-[391px]:px-0! max-[359px]:[&_.ld-design]:hidden!">
          <InstallDialog />
          <LanguageMenu />

          <ThemeToggle />
          <Button onClick={copySignature} className="hidden sm:inline-flex">
            <Copy /> Copy signature
          </Button>
        </div>
      </header>

      {!storageOk && (
        <div className="border-b bg-amber-500/10 px-4 py-1.5 text-center text-xs text-amber-800 dark:text-amber-300">
          Browser storage is unavailable (private mode or full). Your work will not be kept after you close this tab — export it as JSON.
        </div>
      )}

      {/* Mobile: switch between editor and preview */}
      <div className="flex shrink-0 gap-1 border-b p-2 lg:hidden" role="tablist" aria-label="Editor view">
        {(
          [
            { id: "edit", label: "Edit", icon: PencilLine },
            { id: "preview", label: "Preview & export", icon: Eye },
          ] as const
        ).map((v) => (
          <button
            key={v.id}
            role="tab"
            aria-selected={mobileView === v.id}
            onClick={() => setMobileView(v.id)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition-colors",
              mobileView === v.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
            )}
          >
            <v.icon className="size-4" />
            {v.label}
          </button>
        ))}
      </div>

      <main className="grid min-h-0 flex-1 lg:grid-cols-[minmax(380px,460px)_1fr]">
        <aside className={cn("min-h-0 flex-col border-e lg:flex", mobileView === "edit" ? "flex" : "hidden")} aria-label="Signature settings">
          <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col gap-0">
            <div className="shrink-0 border-b px-3 py-2.5">
              <TabsList className="grid h-auto w-full grid-cols-5">
                {TABS.map((t) => (
                  <TabsTrigger key={t.id} value={t.id} className="h-auto min-w-0 flex-col gap-0.5 whitespace-normal [overflow-wrap:anywhere] py-1.5 text-[11px] data-[state=active]:text-primary dark:data-[state=active]:bg-primary/15 dark:data-[state=active]:text-primary">
                    <t.icon className="size-4" />
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {TABS.map((t) => (
                <TabsContent key={t.id} value={t.id} className="p-3 sm:p-4">
                  <t.Panel />
                </TabsContent>
              ))}
            </div>
          </Tabs>
        </aside>

        <section className={cn("min-h-0 flex-col lg:flex", mobileView === "preview" ? "flex" : "hidden")} aria-label="Signature preview">
          <PreviewPanel />
        </section>
      </main>
    </div>
  );
}

/** Text fields keep their own native undo; everywhere else Ctrl/Cmd+Z undoes editor changes. */
function isTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLInputElement && !["checkbox", "radio", "range", "button", "submit", "color"].includes(target.type);
}

function HistoryButtons() {
  const { undo, redo, canUndo, canRedo } = useEditor();
  // The editor only renders in the browser (ssr: false), so navigator is available here.
  const [mod] = useState(() => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || isTextField(e.target)) return;
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((key === "z" && e.shiftKey) || (key === "y" && !e.shiftKey)) {
        e.preventDefault();
        redo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  return (
    <div className="hidden items-center max-[700px]:gap-0! sm:flex">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" onClick={undo} disabled={!canUndo} aria-label="Undo">
            <Undo2 />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Undo <bdi dir="ltr">({mod}+Z)</bdi></TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-sm" onClick={redo} disabled={!canRedo} aria-label="Redo">
            <Redo2 />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Redo <bdi dir="ltr">({mod}+Shift+Z)</bdi></TooltipContent>
      </Tooltip>
    </div>
  );
}

function InstallDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="Install guide" className="gap-1.5">
          <BookOpen className="size-4" />
          <span className="hidden lg:inline">Install guide</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Install your signature</DialogTitle>
          <DialogDescription>Step-by-step instructions for the most popular email clients.</DialogDescription>
        </DialogHeader>
        <InstallGuide />
        <CompatibilityNote />
      </DialogContent>
    </Dialog>
  );
}
