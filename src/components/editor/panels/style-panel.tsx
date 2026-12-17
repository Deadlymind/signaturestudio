"use client";

import { AlignCenter, AlignLeft, AlignRight, ImageIcon, Palette, Ruler, Type } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ACCENT_PRESETS, FONT_OPTIONS } from "@/lib/signature/constants";
import type { Alignment, ContactLabelStyle, PhotoShape } from "@/lib/signature/types";
import { ColorField, Section, SegmentedField, SliderField } from "../fields";
import { useEditor } from "../store";

export function StylePanel() {
  const { config, update } = useEditor();
  const s = config.style;
  const set = (patch: Partial<typeof s>) => update("style", patch);

  return (
    <div className="grid gap-4">
      <Section title="Colours" icon={<Palette />}>
        <ColorField label="Accent colour" value={s.accentColor} onChange={(v) => set({ accentColor: v })} presets={ACCENT_PRESETS} />
        <div className="grid gap-4 sm:grid-cols-2">
          <ColorField label="Text colour" value={s.textColor} onChange={(v) => set({ textColor: v })} />
          <ColorField label="Secondary text" value={s.mutedColor} onChange={(v) => set({ mutedColor: v })} />
        </div>
      </Section>

      <Section title="Typography" description="Only email-safe fonts are offered — web fonts fall back unpredictably." icon={<Type />}>
        <div className="grid gap-2">
          <Label htmlFor="font-family" className="text-xs font-medium text-muted-foreground">
            Font family
          </Label>
          <Select value={s.fontFamily} onValueChange={(v) => set({ fontFamily: v })}>
            <SelectTrigger id="font-family" className="h-9 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONT_OPTIONS.map((f) => (
                <SelectItem key={f.value} value={f.value}>
                  <span style={{ fontFamily: f.value }}>{f.label}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <SliderField label="Base font size" value={s.fontSize} min={10} max={18} onChange={(v) => set({ fontSize: v })} />
        <SliderField label="Name size" value={s.nameSize} min={12} max={32} onChange={(v) => set({ nameSize: v })} />
        <SegmentedField<ContactLabelStyle>
          label="Contact labels"
          value={s.contactLabelStyle}
          options={[
            { value: "icon", label: "Icons" },
            { value: "letter", label: "T: / E:" },
            { value: "word", label: "Phone:" },
            { value: "none", label: "None" },
          ]}
          onChange={(v) => set({ contactLabelStyle: v })}
        />
      </Section>

      <Section title="Images" icon={<ImageIcon />}>
        <SliderField label="Photo size" value={s.photoSize} min={40} max={160} onChange={(v) => set({ photoSize: v })} />
        <SegmentedField<PhotoShape>
          label="Photo shape"
          value={s.photoShape}
          options={[
            { value: "circle", label: "Circle" },
            { value: "rounded", label: "Rounded" },
            { value: "square", label: "Square" },
          ]}
          onChange={(v) => set({ photoShape: v })}
        />
        <SliderField label="Logo width" value={s.logoWidth} min={40} max={240} onChange={(v) => set({ logoWidth: v })} />
        <p className="text-xs text-muted-foreground">
          Outlook for Windows ignores rounded corners and shows square images.
        </p>
      </Section>

      <Section title="Layout" icon={<Ruler />}>
        <SegmentedField<Alignment>
          label="Alignment"
          value={s.alignment}
          options={[
            { value: "left", label: <AlignLeft className="size-4" />, title: "Left" },
            { value: "center", label: <AlignCenter className="size-4" />, title: "Center" },
            { value: "right", label: <AlignRight className="size-4" />, title: "Right" },
          ]}
          onChange={(v) => set({ alignment: v })}
        />
        <SliderField label="Spacing" value={s.spacing} min={2} max={28} onChange={(v) => set({ spacing: v })} />
      </Section>
    </div>
  );
}
