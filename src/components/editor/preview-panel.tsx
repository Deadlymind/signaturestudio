"use client";

import { AlertTriangle, CheckCircle2, Code2, Copy, Download, Eye, Info, Monitor, Moon, Smartphone, Sun, XCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { plural, t } from "@/i18n";
import { useLocale } from "@/use-locale";
import { SignatureFrame } from "@/components/signature-frame";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TEMPLATES } from "@/lib/signature/constants";
import type { SignatureConfig } from "@/lib/signature/types";
import { GMAIL_SIGNATURE_LIMIT, type Issue } from "@/lib/signature/validate";
import { cn } from "@/lib/utils";
import { useEditor } from "./store";
import { useExportActions } from "./use-export";

type Bg = "light" | "dark";
type Device = "desktop" | "mobile";
type View = "preview" | "html";

const BG = { light: "#FFFFFF", dark: "#1E1E1E" } as const;

function sameUrl(a: string, b: string): boolean {
  try {
    return new URL(a).href === new URL(b).href;
  } catch {
    return a.trim() === b.trim();
  }
}

/** Turn image URLs that failed to load in the preview into readable issues. */
function brokenImageIssues(srcs: string[], config: SignatureConfig): Issue[] {
  const named: { url: string; field: string; label: string }[] = [
    { url: config.details.photoUrl, field: "photoUrl", label: "Profile photo" },
    { url: config.details.logoUrl, field: "logoUrl", label: "Company logo" },
    { url: config.banner.imageUrl, field: "banner", label: "Banner image" },
  ];
  const issues: Issue[] = [];
  let icons = 0;
  for (const src of new Set(srcs)) {
    const match = named.find((n) => n.url && sameUrl(n.url, src));
    if (match) {
      issues.push({
        level: "error",
        field: match.field,
        message: t(`${match.label} couldn’t be loaded. Check the link is public and opens the image itself, not a web page about it.`),
      });
    } else {
      icons++;
    }
  }
  if (icons) {
    issues.push({
      level: "warning",
      field: "icons",
      message: plural(
        icons,
        "{count} icon image couldn’t be loaded. Check your internet connection; icons are served from a public CDN.",
        "{count} icon images couldn’t be loaded. Check your internet connection; icons are served from a public CDN.",
      ),
    });
  }
  return issues;
}

export function PreviewPanel() {
  const lang = useLocale();
  const { html, config, issues: configIssues } = useEditor();
  const { copySignature, copySource, download } = useExportActions();
  const [brokenSrcs, setBrokenSrcs] = useState<string[]>([]);
  const issues = useMemo(() => [...brokenImageIssues(brokenSrcs, config), ...configIssues], [brokenSrcs, config, configIssues]);
  const [bg, setBg] = useState<Bg>("light");
  const [device, setDevice] = useState<Device>("desktop");
  const [view, setView] = useState<View>("preview");

  const template = TEMPLATES.find((t) => t.id === config.templateId);
  const size = html.length;
  const counts = { size: size.toLocaleString(lang), limit: GMAIL_SIGNATURE_LIMIT.toLocaleString(lang) };
  const pct = Math.min(100, Math.round((size / GMAIL_SIGNATURE_LIMIT) * 100));
  const dark = bg === "dark";

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
        <ToggleGroup type="single" size="sm" variant="outline" spacing={0} value={view} onValueChange={(v) => v && setView(v as View)} aria-label="Preview mode">
          <ToggleGroupItem value="preview" className="gap-1.5 px-2.5 text-xs">
            <Eye className="size-3.5" /> Preview
          </ToggleGroupItem>
          <ToggleGroupItem value="html" className="gap-1.5 px-2.5 text-xs">
            <Code2 className="size-3.5" /> HTML
          </ToggleGroupItem>
        </ToggleGroup>

        {view === "preview" && (
          <>
            <ToggleGroup type="single" size="sm" variant="outline" spacing={0} value={bg} onValueChange={(v) => v && setBg(v as Bg)} aria-label="Preview background">
              <ToggleGroupItem value="light" aria-label="Light background" title="Light background">
                <Sun className="size-3.5" />
              </ToggleGroupItem>
              <ToggleGroupItem value="dark" aria-label="Dark background" title="Dark background">
                <Moon className="size-3.5" />
              </ToggleGroupItem>
            </ToggleGroup>
            <ToggleGroup type="single" size="sm" variant="outline" spacing={0} value={device} onValueChange={(v) => v && setDevice(v as Device)} aria-label="Preview width">
              <ToggleGroupItem value="desktop" aria-label="Desktop width" title="Desktop width">
                <Monitor className="size-3.5" />
              </ToggleGroupItem>
              <ToggleGroupItem value="mobile" aria-label="Mobile width" title="Mobile width">
                <Smartphone className="size-3.5" />
              </ToggleGroupItem>
            </ToggleGroup>
          </>
        )}

        <div className="ms-auto flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <div translate="no" className="hidden items-center gap-2 sm:flex" aria-label={t("Signature size {size} of {limit} characters", lang === "en" ? { size, limit: GMAIL_SIGNATURE_LIMIT } : counts)}>
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", pct >= 100 ? "bg-destructive" : pct > 85 ? "bg-amber-500" : "bg-emerald-500")}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {lang === "en" ? `${(size / 1000).toFixed(1)}k` : size.toLocaleString(lang, { notation: "compact", maximumFractionDigits: 1 })}
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              <span translate="no">{t("{size} of {limit} characters allowed by Gmail", counts)}</span>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Canvas */}
      <div className="min-h-0 flex-1 overflow-auto bg-muted/40 bg-checker p-4 sm:p-6">
        {view === "preview" ? (
          <div
            className={cn("mx-auto transition-[max-width] duration-300", device === "mobile" ? "max-w-[390px]" : "max-w-3xl")}
          >
            <EmailMock dark={dark}>
              <SignatureFrame html={html} background={BG[bg]} padding={0} title="Your email signature" onBrokenImages={setBrokenSrcs} />
            </EmailMock>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              {template && <span translate="no">{t(`${template.name} template`)}</span>} · {dark ? "Dark background — check logos and text stay readable." : "Previewed exactly as exported. Links open in a new tab."}
            </p>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl">
            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
              <div className="flex items-center justify-between border-b px-4 py-2">
                <span translate="no" className="text-xs font-medium text-muted-foreground"><bdi>signature.html</bdi> · {t("{count} chars", { count: counts.size })}</span>
                <Button size="xs" variant="outline" onClick={copySource}>
                  <Copy /> Copy
                </Button>
              </div>
              <pre className="max-h-[60vh] overflow-auto p-4 font-mono text-[11px] leading-relaxed break-all whitespace-pre-wrap text-foreground/90">
                <code>{html}</code>
              </pre>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Table-based markup with inline CSS only. No JavaScript, no external stylesheets — it works without SignatureStudio.
            </p>
          </div>
        )}

        <IssueList issues={issues} />
      </div>

      {/* Export bar */}
      <div className="flex flex-wrap items-center gap-2 border-t bg-background/80 px-4 py-3 backdrop-blur [&_button]:h-auto [&_button]:min-h-9 [&_button]:py-1">
        <Button onClick={copySignature} className="flex-1 basis-28 sm:flex-none">
          <Copy /> Copy signature
        </Button>
        <Button variant="outline" onClick={copySource} className="flex-1 basis-28 sm:flex-none">
          <Code2 /> Copy HTML
        </Button>
        <Button variant="outline" onClick={download} className="flex-1 basis-28 sm:flex-none">
          <Download /> Download HTML
        </Button>
        <span className="ms-auto hidden text-xs text-muted-foreground lg:inline">
          {issues.some((i) => i.level === "error") ? "Fix the errors above before installing." : "Ready to install."}
        </span>
      </div>
    </div>
  );
}

function EmailMock({ dark, children }: { dark: boolean; children: React.ReactNode }) {
  const fg = dark ? "text-neutral-300" : "text-neutral-700";
  const sub = dark ? "text-neutral-500" : "text-neutral-400";
  const border = dark ? "border-neutral-800" : "border-neutral-200";
  return (
    <div
      className={cn("overflow-hidden rounded-xl border shadow-xl shadow-black/5", border)}
      style={{ backgroundColor: BG[dark ? "dark" : "light"] }}
    >
      <div className={cn("flex items-center gap-1.5 border-b px-4 py-2.5", border)}>
        <span className="size-2.5 rounded-full bg-red-400" />
        <span className="size-2.5 rounded-full bg-amber-400" />
        <span className="size-2.5 rounded-full bg-emerald-400" />
        <span className={cn("ms-3 text-xs font-medium", sub)}>New message</span>
      </div>
      <div className={cn("space-y-1.5 border-b px-5 py-3 text-xs", border, sub)}>
        <div>
          To: <bdi className={fg}>jordan@client.com</bdi>
        </div>
        <div>
          Subject: <span className={fg}>Following up on our call</span>
        </div>
      </div>
      <div className="px-5 pt-5 pb-6">
        <div className={cn("mb-5 space-y-3 text-sm leading-relaxed", fg)} style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
          <p>Hi Jordan,</p>
          <p>Thanks for your time today. I&apos;ve attached the proposal we discussed — let me know if you have any questions.</p>
          <p>Best regards,</p>
        </div>
        {children}
      </div>
    </div>
  );
}

function IssueList({ issues }: { issues: Issue[] }) {
  if (!issues.length) {
    return (
      <div className="mx-auto mt-4 flex max-w-3xl items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="size-4 shrink-0" />
        No compatibility issues found.
      </div>
    );
  }
  return (
    <ul className="mx-auto mt-4 grid max-w-3xl gap-2" aria-label="Compatibility checks">
      {issues.map((issue, i) => {
        const Icon = issue.level === "error" ? XCircle : issue.level === "warning" ? AlertTriangle : Info;
        return (
          <li
            key={`${issue.field}-${i}`}
            className={cn(
              "flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed",
              issue.level === "error" && "border-destructive/30 bg-destructive/5 text-destructive",
              issue.level === "warning" && "border-amber-500/30 bg-amber-500/5 text-amber-800 dark:text-amber-300",
              issue.level === "info" && "bg-background text-muted-foreground",
            )}
          >
            <Icon className="mt-0.5 size-3.5 shrink-0" />
            <span translate="no">{issue.message}</span>
          </li>
        );
      })}
    </ul>
  );
}
