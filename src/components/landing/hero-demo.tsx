"use client";

import { useMemo, useState } from "react";
import { SignatureFrame } from "@/components/signature-frame";
import { displayConfig, freshSample } from "@/lib/signature/sample";
import { useLocale } from "@/use-locale";
import { renderSignature } from "@/lib/signature/render";
import { ACCENT_PRESETS, TEMPLATES } from "@/lib/signature/constants";
import type { TemplateId } from "@/lib/signature/types";
import { cn } from "@/lib/utils";

const DEMO_TEMPLATES: TemplateId[] = ["classic", "modern", "card", "executive", "corporate"];
const DEMO_COLORS = ACCENT_PRESETS.slice(0, 6);

/** A small live demo: switch template and accent colour, preview updates instantly. */
export function HeroDemo() {
  const lang = useLocale();
  const [templateId, setTemplateId] = useState<TemplateId>("classic");
  const [accent, setAccent] = useState(DEMO_COLORS[0]);
  const html = useMemo(() => {
    const c = displayConfig(freshSample(), lang);
    c.meeting.enabled = true;
    c.meeting.url = "https://cal.com/avery";
    c.style.accentColor = accent;
    return renderSignature(c, templateId);
  }, [templateId, accent, lang]);

  return (
    <div className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-indigo-500/25 via-violet-500/15 to-transparent blur-2xl" />
      <div className="overflow-hidden rounded-2xl border bg-white shadow-2xl shadow-indigo-500/10 dark:border-white/10">
        <div className="flex items-center gap-1.5 border-b border-neutral-200 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-red-400" />
          <span className="size-2.5 rounded-full bg-amber-400" />
          <span className="size-2.5 rounded-full bg-emerald-400" />
          <span className="ms-3 text-xs font-medium text-neutral-400">Re: Partnership proposal</span>
        </div>
        <div className="px-5 pt-4 pb-5">
          <p className="mb-4 text-sm leading-relaxed text-neutral-600" style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
            Great talking today — proposal attached. Speak soon!
          </p>
          <SignatureFrame html={html} padding={0} title="Example email signature" />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card/80 p-2 backdrop-blur">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Try a template">
          {DEMO_TEMPLATES.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTemplateId(id)}
              aria-pressed={templateId === id}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                templateId === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {TEMPLATES.find((t) => t.id === id)?.name}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 pe-1" role="group" aria-label="Try an accent colour">
          {DEMO_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setAccent(c)}
              aria-label={`Accent ${c}`}
              aria-pressed={accent === c}
              className={cn("size-5 rounded-full transition-transform hover:scale-110", accent === c && "ring-2 ring-ring ring-offset-2 ring-offset-background")}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
