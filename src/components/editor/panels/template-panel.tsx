"use client";

import { useState } from "react";
import { TemplateCard } from "@/components/template-card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TEMPLATE_CATEGORIES, TEMPLATES } from "@/lib/signature/constants";
import type { TemplateCategory } from "@/lib/signature/types";
import { useEditor } from "../store";

export function TemplatePanel() {
  const { config, setTemplate } = useEditor();
  const [category, setCategory] = useState<TemplateCategory | "all">("all");
  const list = TEMPLATES.filter((t) => category === "all" || t.category === category);

  return (
    <div className="grid gap-4">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        spacing={0}
        value={category}
        onValueChange={(v) => v && setCategory(v as TemplateCategory | "all")}
        aria-label="Filter templates by category"
        className="w-full items-stretch"
      >
        {TEMPLATE_CATEGORIES.map((c) => (
          <ToggleGroupItem key={c.id} value={c.id} className="h-auto min-h-7 min-w-0 flex-1 py-1 text-xs whitespace-normal [overflow-wrap:anywhere]">
            {c.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
        {list.map((t) => (
          <TemplateCard
            key={t.id}
            template={t}
            config={config}
            selected={config.templateId === t.id}
            onSelect={() => setTemplate(t.id)}
            compact
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Thumbnails use your own details. Templates marked as photo- or logo-based look best with those images set.
      </p>
    </div>
  );
}
