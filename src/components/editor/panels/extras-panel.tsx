"use client";

import { CalendarClock, Megaphone, MousePointerClick, ShieldCheck } from "lucide-react";
import { Section, SegmentedField, SliderField, TextField } from "../fields";
import { useEditor } from "../store";

export function ExtrasPanel() {
  const { config, update, issues } = useEditor();
  const { cta, meeting, banner, disclaimer } = config;
  const issueFor = (field: string) => issues.find((i) => i.field === field && i.level !== "info")?.message;

  return (
    <div className="grid gap-4">
      <Section
        title="Call-to-action button"
        description="A bulletproof, table-based button that renders in every client."
        icon={<MousePointerClick />}
        enabled={cta.enabled}
        onEnabledChange={(v) => update("cta", { enabled: v })}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Button text" value={cta.text} onChange={(v) => update("cta", { text: v })} placeholder="Visit our website" />
          <TextField
            label="Button link"
            type="url"
            value={cta.url}
            onChange={(v) => update("cta", { url: v })}
            placeholder="https://…"
            error={issueFor("cta")}
          />
        </div>
        <SegmentedField
          label="Button style"
          value={cta.variant}
          options={[
            { value: "filled", label: "Filled" },
            { value: "outline", label: "Outline" },
          ]}
          onChange={(v) => update("cta", { variant: v })}
        />
        <SliderField label="Corner radius" value={cta.radius} min={0} max={24} onChange={(v) => update("cta", { radius: v })} />
      </Section>

      <Section
        title="Meeting booking link"
        description="Calendly, Cal.com, Google Calendar or Microsoft Bookings. Shown as a second button."
        icon={<CalendarClock />}
        enabled={meeting.enabled}
        onEnabledChange={(v) => update("meeting", { enabled: v })}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Button text" value={meeting.text} onChange={(v) => update("meeting", { text: v })} placeholder="Book a meeting" />
          <TextField
            label="Booking URL"
            type="url"
            value={meeting.url}
            onChange={(v) => update("meeting", { url: v })}
            placeholder="https://calendly.com/you"
            error={issueFor("meeting")}
          />
        </div>
      </Section>

      <Section
        title="Promotional banner"
        description="A clickable image below your signature. Recommended: 600×150 px PNG/JPG."
        icon={<Megaphone />}
        enabled={banner.enabled}
        onEnabledChange={(v) => update("banner", { enabled: v })}
      >
        <TextField
          label="Banner image URL"
          type="url"
          value={banner.imageUrl}
          onChange={(v) => update("banner", { imageUrl: v })}
          placeholder="https://…/banner.png"
          error={issueFor("banner")}
        />
        <TextField label="Banner link" type="url" value={banner.linkUrl} onChange={(v) => update("banner", { linkUrl: v })} placeholder="https://…" />
        <TextField label="Alt text" value={banner.alt} onChange={(v) => update("banner", { alt: v })} hint="Shown when images are blocked." />
        <SliderField label="Banner width" value={banner.width} min={200} max={600} step={10} onChange={(v) => update("banner", { width: v })} />
      </Section>

      <Section
        title="Confidentiality disclaimer"
        description="Small legal text under your signature."
        icon={<ShieldCheck />}
        enabled={disclaimer.enabled}
        onEnabledChange={(v) => update("disclaimer", { enabled: v })}
      >
        <TextField label="Disclaimer text" multiline rows={5} value={disclaimer.text} onChange={(v) => update("disclaimer", { text: v })} />
      </Section>
    </div>
  );
}
