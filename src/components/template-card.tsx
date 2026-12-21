"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { SignatureFrame } from "@/components/signature-frame";
import { Badge } from "@/components/ui/badge";
import { renderSignature } from "@/lib/signature/render";
import { displayConfig, freshSample } from "@/lib/signature/sample";
import { useLocale } from "@/use-locale";
import { rtl } from "@/i18n";
import type { TemplateMeta } from "@/lib/signature/constants";
import type { SignatureConfig } from "@/lib/signature/types";
import { cn } from "@/lib/utils";

interface TemplateCardProps {
  template: TemplateMeta;
  config: SignatureConfig;
  selected?: boolean;
  onSelect?: () => void;
  href?: string;
  compact?: boolean;
}

export function TemplateCard({ template, config, selected, onSelect, href, compact }: TemplateCardProps) {
  // Thumbnails never include banners or disclaimers — they are about layout.
  const lang = useLocale();
  const html = useMemo(
    () => {
      // Only gallery links receive server-seeded examples. Editor cards
      // already contain the user's data and localized untouched fields.
      const view = href ? displayConfig(freshSample(config), lang) : config;
      return renderSignature(
        { ...view, banner: { ...view.banner, enabled: false }, disclaimer: { ...view.disclaimer, enabled: false }, style: { ...view.style, alignment: rtl() ? "right" : "left" } },
        template.id,
      );
    },
    [config, template.id, href, lang],
  );

  const body = (
    <>
      <div className="relative overflow-hidden rounded-lg border border-black/5 bg-white">
        <SignatureFrame
          html={html}
          padding={14}
          virtualWidth={600}
          title={`${template.name} template preview`}
          className={compact ? "aspect-[2/1] w-full" : "aspect-[16/9] w-full"}
        />
        {selected && (
          <span className="absolute top-2 end-2 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground shadow">
            <Check className="size-3.5" />
          </span>
        )}
      </div>
      <div className={cn("flex flex-1 flex-wrap items-start justify-between gap-2", compact ? "mt-2 px-0.5" : "mt-3 px-0.5")}>
        <div className="min-w-0">
          <div className="text-sm font-semibold">{template.name}</div>
          {!compact && <p className="mt-0.5 text-xs text-muted-foreground">{template.description}</p>}
        </div>
        <Badge variant="secondary" className="shrink-0 capitalize">
          {template.category}
        </Badge>
      </div>
    </>
  );

  const className = cn(
    "group flex h-full w-full flex-col rounded-xl border bg-card p-2.5 text-start transition-[border-color,box-shadow] hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
    selected ? "border-primary ring-2 ring-primary/30" : "hover:border-foreground/20",
  );

  if (href) {
    return (
      <Link href={href} className={className} aria-label={`Use the ${template.name} template`}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onSelect} className={className} aria-pressed={selected} aria-label={`${template.name} template`}>
      {body}
    </button>
  );
}
